using System.Collections.Concurrent;
using System.IO;
using System.Text.Json;
using PrimeCut.Engine;

namespace PrimeCut.App;

/// <summary>
/// Ondas de los sonidos de la biblioteca: se calculan una vez con FFmpeg y se guardan en una
/// cache que solo vale mientras no cambie el tamano ni la fecha del archivo.
/// </summary>
internal sealed class SoundPeaks : IDisposable
{
    private const int Batch = 48;
    private const string FileName = "sonidos-ondas.json";

    private sealed class Entry
    {
        public long Size { get; set; }
        public long Modified { get; set; }
        public double Seconds { get; set; }
        public string Peaks { get; set; } = "";
    }

    private sealed class CacheFile
    {
        public int Version { get; set; }
        public Dictionary<string, Entry> Entries { get; set; } = new();
    }

    /// <summary>Lo que se contesta a la ventana por cada sonido que salio bien.</summary>
    internal sealed record PeakDto(string Path, string Peaks, double Seconds);

    private readonly string file;
    private readonly object gate = new();
    private readonly Dictionary<string, Entry> remembered = new(StringComparer.OrdinalIgnoreCase);
    private readonly ConcurrentDictionary<string, byte> broken = new(StringComparer.OrdinalIgnoreCase);
    private readonly ConcurrentDictionary<string, Task<PeakDto?>> working = new(StringComparer.OrdinalIgnoreCase);
    private readonly SemaphoreSlim windowSlots = new(Math.Max(2, Environment.ProcessorCount - 1));
    private readonly CancellationTokenSource closing = new();
    private readonly object prepareGate = new();
    private readonly HashSet<string> pending = new(StringComparer.OrdinalIgnoreCase);
    private Task? preparing;
    private int windowActive;
    private int changed;
    private int closed;

    public SoundPeaks(string folder)
    {
        file = Path.Combine(folder, FileName);
        Load();
    }

    /// <summary>
    /// Las ondas pedidas por la ventana, calculando solo las que falten. Se hace en paralelo
    /// (un nucleo libre como maximo) y nunca dos veces el mismo archivo.
    /// </summary>
    public async Task<List<PeakDto>> GetAsync(IReadOnlyList<string> paths, CancellationToken ct)
    {
        var unique = paths.Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        var done = await Task.WhenAll(unique.Select(path => WindowAsync(path, ct)));
        return done.Where(one => one is not null).Select(one => one!).ToList();
    }

    /// <summary>
    /// Prepara en segundo plano las ondas de toda la biblioteca. Dos a la vez como mucho y
    /// cediendo el paso a lo que pida la ventana. Si la biblioteca cambia, recoge lo nuevo.
    /// </summary>
    public void Prepare(IEnumerable<string> paths)
    {
        if (Volatile.Read(ref closed) != 0) return;
        lock (prepareGate)
        {
            foreach (var path in paths) pending.Add(path);
            if (preparing is { IsCompleted: false }) return;
            preparing = Task.Run(PrepareAsync);
        }
    }

    public void Dispose()
    {
        if (Interlocked.Exchange(ref closed, 1) != 0) return;
        closing.Cancel();
        lock (gate) SaveLocked();
    }

    private async Task<PeakDto?> WindowAsync(string path, CancellationToken ct)
    {
        if (Cached(path) is { } known) return known;
        if (broken.ContainsKey(path)) return null;
        Interlocked.Increment(ref windowActive);
        try
        {
            await windowSlots.WaitAsync(ct);
            try
            {
                // Puede haberlo terminado el segundo plano mientras se esperaba el turno.
                if (Cached(path) is { } ready) return ready;
                return await ObtainAsync(path, ct);
            }
            finally
            {
                windowSlots.Release();
            }
        }
        finally
        {
            Interlocked.Decrement(ref windowActive);
        }
    }

    private async Task<PeakDto?> ObtainAsync(string path, CancellationToken ct)
    {
        if (Cached(path) is { } known) return known;
        if (broken.ContainsKey(path)) return null;
        // Dos peticiones del mismo archivo comparten una sola tarea y un solo temporal.
        var task = working.GetOrAdd(path, next => ComputeAsync(next));
        try
        {
            return await task.WaitAsync(ct);
        }
        finally
        {
            if (task.IsCompleted) working.TryRemove(KeyValuePair.Create(path, task));
        }
    }

    private async Task<PeakDto?> ComputeAsync(string path)
    {
        try
        {
            var (peaks, seconds) = await Task.Run(() => MediaTools.SoundPeaksAsync(path, closing.Token), closing.Token);
            var info = new FileInfo(path);
            return Remember(path, info, Convert.ToBase64String(peaks), seconds);
        }
        catch (OperationCanceledException)
        {
            return null;
        }
        catch (Exception e) when (e is not OperationCanceledException)
        {
            // Un audio danado se recuerda en esta sesion: no se reintenta sin parar.
            broken.TryAdd(path, 0);
            return null;
        }
    }

    private PeakDto? Cached(string path)
    {
        Entry? entry;
        lock (gate)
        {
            if (!remembered.TryGetValue(path, out entry)) return null;
        }
        try
        {
            var info = new FileInfo(path);
            if (!info.Exists || info.Length != entry.Size || info.LastWriteTimeUtc.Ticks != entry.Modified) return null;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            return null;
        }
        return new PeakDto(path, entry.Peaks, entry.Seconds);
    }

    private PeakDto Remember(string path, FileInfo info, string peaks, double seconds)
    {
        lock (gate)
        {
            remembered[path] = new Entry
            {
                Size = info.Length,
                Modified = info.LastWriteTimeUtc.Ticks,
                Seconds = seconds,
                Peaks = peaks,
            };
            if (++changed >= Batch) SaveLocked();
        }
        return new PeakDto(path, peaks, seconds);
    }

    private void Load()
    {
        try
        {
            if (!File.Exists(file)) return;
            var store = JsonSerializer.Deserialize<CacheFile>(File.ReadAllText(file));
            if (store is null || store.Version != 1 || store.Entries is null) return;
            foreach (var (path, entry) in store.Entries)
            {
                if (entry is null || entry.Peaks.Length == 0) continue;
                if (Convert.FromBase64String(entry.Peaks).Length != MediaTools.SoundBars) continue;
                remembered[path] = entry;
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or JsonException or FormatException)
        {
            // Cache corrupta o de otra version: se ignora entera y se vuelve a hacer.
            remembered.Clear();
        }
    }

    /// <summary>Se escribe en un temporal y se renombra: nunca queda un archivo a medias con el nombre bueno.</summary>
    private void SaveLocked()
    {
        if (changed == 0) return;
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(file)!);
            var store = new CacheFile
            {
                Version = 1,
                Entries = new Dictionary<string, Entry>(remembered, StringComparer.OrdinalIgnoreCase),
            };
            var temp = $"{file}.{Environment.ProcessId}.{Guid.NewGuid():N}.tmp";
            try
            {
                File.WriteAllText(temp, JsonSerializer.Serialize(store));
                File.Move(temp, file, overwrite: true);
                changed = 0;
            }
            finally
            {
                TryDelete(temp);
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // La cache es opcional: se vuelve a intentar en la siguiente tanda.
        }
    }

    private async Task PrepareAsync()
    {
        var workers = Enumerable.Range(0, 2).Select(_ => PrepareWorkerAsync()).ToArray();
        await Task.WhenAll(workers);
        // Lo que no llenó una tanda también queda guardado, aunque la aplicación se cierre a la fuerza.
        lock (gate) SaveLocked();
        lock (prepareGate)
        {
            if (pending.Count > 0)
            {
                preparing = Task.Run(PrepareAsync);
                return;
            }
            preparing = null;
        }
    }

    private async Task PrepareWorkerAsync()
    {
        while (!closing.IsCancellationRequested)
        {
            string? next;
            lock (prepareGate)
            {
                next = pending.FirstOrDefault(path => !broken.ContainsKey(path));
                if (next is null)
                {
                    pending.Clear();
                    return;
                }
                pending.Remove(next);
            }
            // La ventana manda: mientras pide ondas, el segundo plano espera.
            while (!closing.IsCancellationRequested && Volatile.Read(ref windowActive) > 0)
            {
                try
                {
                    await Task.Delay(150, closing.Token);
                }
                catch (OperationCanceledException)
                {
                    return;
                }
            }
            try
            {
                if (!broken.ContainsKey(next)) await ObtainAsync(next, closing.Token);
            }
            catch (OperationCanceledException)
            {
                return;
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
                // Un archivo que no se puede leer no detiene el resto.
            }
        }
    }

    private static void TryDelete(string path)
    {
        try
        {
            File.Delete(path);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Un temporal que se queda no impide usar la cache.
        }
    }
}
