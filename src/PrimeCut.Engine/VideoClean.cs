using System.Globalization;

namespace PrimeCut.Engine;

/// <summary>Hacia dónde se mira dentro de un video de 360 grados.</summary>
/// <param name="Planet">Vista de planeta pequeño en vez de la de una cámara normal.</param>
/// <param name="YawTo">Hasta dónde gira mientras dura el tramo (de From a To, en segundos desde el primer cuadro); null: quieto.</param>
public sealed record SphereView(double Yaw, double Pitch, double Fov, bool Planet, double? YawTo, double From, double To, int Width, int Height);

/// <param name="Noise">Ruido de imagen que se quita, de 0 a 100.</param>
/// <param name="Flicker">Iguala la luz entre cuadros (tubos, pantallas, cámara rápida).</param>
/// <param name="Lens">Curva del lente: positivo endereza lo abombado (GoPro, dron); negativo, lo hundido. De -100 a 100.</param>
public sealed record CleanOptions(double Noise, bool Flicker, double Lens, SphereView? Sphere);

/// <summary>Arreglos de imagen que se hacen una vez y quedan en una copia del video: ruido, parpadeo, lente y 360 grados.</summary>
public static class VideoClean
{
    private static string N(double value) => value.ToString("0.####", CultureInfo.InvariantCulture);

    /// <summary>Los filtros, en el orden en que hacen falta. `fps`: cuadros por segundo del video, para el giro de un 360.</summary>
    public static string Filters(CleanOptions options, double fps = 30)
    {
        List<string> steps = [];
        // El parpadeo primero: con la luz igual, el ruido se compara mejor entre un cuadro y el siguiente.
        if (options.Flicker) steps.Add("deflicker=mode=pm:size=9");
        if (options.Noise > 0)
        {
            var n = Math.Clamp(options.Noise, 0, 100) / 100;
            steps.Add($"hqdn3d={N(1 + 7 * n)}:{N(0.75 + 5.25 * n)}:{N(2 + 12 * n)}:{N(1.5 + 9 * n)}");
        }
        if (Math.Abs(options.Lens) > 0.5)
        {
            var k = -Math.Clamp(options.Lens, -100, 100) / 100 * 0.45;
            steps.Add($"lenscorrection=k1={N(k)}:k2={N(k * 0.1)}:i=bilinear");
            // Al hundir la imagen quedan las esquinas en negro: se acerca lo justo para no enseñarlas.
            if (k > 0) steps.Add($"crop=iw/{N(1 + k * 1.1)}:ih/{N(1 + k * 1.1)},scale=ceil(iw*{N(1 + k * 1.1)}/2)*2:ceil(ih*{N(1 + k * 1.1)}/2)*2:flags=bicubic,setsar=1");
        }
        if (options.Sphere is { } s)
        {
            if (s.YawTo is not null) steps.Add(Turn(s, fps));
            var tall = s.Height * 1.0 / Math.Max(1, s.Width);
            var fov = Math.Clamp(s.Fov, 30, s.Planet ? 340 : 150);
            // La apertura es a lo ancho; a lo alto, la que le toca por la forma del cuadro.
            var high = s.Planet ? fov * tall : 2 * Math.Atan(Math.Tan(fov * Math.PI / 360) * tall) * 180 / Math.PI;
            steps.Add($"v360=input=e:output={(s.Planet ? "sg" : "flat")}:yaw={N(s.Yaw)}:pitch={N(s.Planet ? -90 : s.Pitch)}:h_fov={N(fov)}:v_fov={N(Math.Clamp(high, 10, 340))}:w={s.Width}:h={s.Height}:interp=cubic:reset_rot=1");
            steps.Add("setsar=1");
        }
        return string.Join(",", steps);
    }

    /// <summary>
    /// El giro de un video de 360: girar la esfera es correr el cuadro de lado, y lo que sale por un borde entra por el otro.
    /// Así el mapa de v360 se calcula una sola vez; cambiándole el ángulo lo rehacía en cada cuadro y tardaba cuatro veces más.
    /// </summary>
    public static string Turn(SphereView s, double fps)
    {
        var perFrame = ((s.YawTo ?? s.Yaw) - s.Yaw) / 360 / Math.Max(1, Math.Max(0.1, s.To - s.From) * fps);
        var start = -perFrame * s.From * fps;
        return $"scroll=h={Fine(Math.Clamp(perFrame, -1, 1))}:hpos={Fine(start - Math.Floor(start))}";
    }

    private static string Fine(double value) => value.ToString("0.########", CultureInfo.InvariantCulture);

    public static async Task RunAsync(string source, MediaSummary media, CleanOptions options, string output, CancellationToken ct = default)
    {
        var filters = Filters(options, media.Fps > 0 ? media.Fps : 30);
        if (filters.Length == 0) throw new InvalidOperationException("No hay nada que arreglar en el video.");
        var tone = media.IsHdr ? MediaSummary.ToneMap + "," : "";
        await FFmpeg.RunBackgroundAsync(
            ["-i", source, "-map", "0:v:0", "-map", "0:a:0?", "-sn", "-dn", "-vf", tone + filters,
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", "-g", "30", "-c:a", "copy", output], ct: ct);
    }
}
