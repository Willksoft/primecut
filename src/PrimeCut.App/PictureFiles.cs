using System.IO;
using System.Text;

namespace PrimeCut.App;

/// <summary>
/// Qué archivos son fotos. Manda lo que llevan dentro y no su nombre: una descarga sin extensión o
/// con la que no es se reconoce igual.
/// </summary>
public static class PictureFiles
{
    public enum Kind
    {
        /// <summary>No es una foto: video o audio.</summary>
        None,
        /// <summary>La abre Windows (y, si no puede, FFmpeg).</summary>
        Windows,
        /// <summary>AVIF y HEIC: FFmpeg, que respeta la transparencia.</summary>
        Ffmpeg,
        /// <summary>Dibujo vectorial: lo dibuja la interfaz.</summary>
        Svg,
    }

    public static readonly string[] Extensions =
        [".jpg", ".jpeg", ".jfif", ".png", ".webp", ".bmp", ".tif", ".tiff", ".avif", ".heic", ".heif", ".svg"];

    public static Kind Detect(string path)
    {
        var head = new byte[4096];
        int read;
        try
        {
            using var stream = File.OpenRead(path);
            read = stream.ReadAtLeast(head, head.Length, throwOnEndOfStream: false);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Que lo diga el lector de siempre, con su aviso.
            return Kind.None;
        }
        return Detect(head.AsSpan(0, read), Path.GetExtension(path).ToLowerInvariant());
    }

    public static Kind Detect(ReadOnlySpan<byte> head, string extension)
    {
        if (head.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47]) || head.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF])) return Kind.Windows;
        if (head.StartsWith("II*\0"u8) || head.StartsWith("MM\0*"u8)) return Kind.Windows;
        if (head.Length >= 12 && head.StartsWith("RIFF"u8)) return head[8..12].SequenceEqual("WEBP"u8) ? Kind.Windows : Kind.None;
        if (head.Length >= 12 && head[4..8].SequenceEqual("ftyp"u8))
        {
            var brand = Encoding.ASCII.GetString(head[8..12]);
            // «avis» es una animación: se queda como video.
            return brand is "avif" or "heic" or "heix" or "heim" or "heis" or "mif1" ? Kind.Ffmpeg : Kind.None;
        }
        if (IsSvg(head)) return Kind.Svg;
        // BMP solo con su nombre: dos letras son muy poco para fiarse.
        if (extension == ".bmp" && head.StartsWith("BM"u8)) return Kind.Windows;
        // Sin una cabecera conocida, decide el nombre (y si miente, saldrá el aviso de que no se puede leer).
        return extension switch
        {
            ".svg" => Kind.Svg,
            ".avif" or ".heic" or ".heif" => Kind.Ffmpeg,
            _ => Extensions.Contains(extension) ? Kind.Windows : Kind.None,
        };
    }

    private static bool IsSvg(ReadOnlySpan<byte> head)
    {
        var text = Encoding.UTF8.GetString(head).TrimStart('﻿', ' ', '\t', '\r', '\n');
        if (!text.StartsWith('<')) return false;
        // Antes de <svg puede haber la declaración XML, comentarios o el tipo de documento.
        var at = text.IndexOf("<svg", StringComparison.OrdinalIgnoreCase);
        return at == 0 || (at > 0 && (text.StartsWith("<?xml", StringComparison.Ordinal) || text.StartsWith("<!", StringComparison.Ordinal)));
    }
}
