namespace PrimeCut.Engine;

/// <summary>Cuidados de los trozos que luego se unen sin recodificar.</summary>
internal static class Pieces
{
    private const int Packet = 188;
    private const int Least = 64 * Packet;

    /// <summary>
    /// Un MPEG-TS muy pequeño (unos pocos cuadros negros) no se reconoce al unir, y FFmpeg se detiene
    /// ahí sin dar error: el video salía cortado. Se rellena con paquetes vacíos hasta que se reconozca.
    /// </summary>
    public static async Task PadAsync(string path, CancellationToken ct)
    {
        if (!path.EndsWith(".ts", StringComparison.OrdinalIgnoreCase)) return;
        var length = new FileInfo(path).Length;
        if (length >= Least) return;
        var empty = new byte[Packet];
        Array.Fill(empty, (byte)0xFF);
        (empty[0], empty[1], empty[2], empty[3]) = (0x47, 0x1F, 0xFF, 0x10);
        await using var file = new FileStream(path, FileMode.Append);
        for (; length < Least; length += Packet) await file.WriteAsync(empty, ct);
    }

    /// <summary>Cuántos cuadros tiene de verdad el video de un archivo.</summary>
    public static async Task<int> FramesAsync(string path, CancellationToken ct)
    {
        var text = await FFmpeg.ProbeAsync(
            ["-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", path], ct);
        var first = text.AsSpan().Trim();
        var end = first.IndexOfAny('\r', '\n');
        if (end >= 0) first = first[..end];
        return int.TryParse(first.TrimEnd(','), out var frames) ? frames : 0;
    }
}
