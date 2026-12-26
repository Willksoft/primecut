using System.Diagnostics;
using System.IO;
using System.Net.Mail;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace PrimeCut.App;

/// <summary>
/// Lo compartido por Google Drive y los tableros. Aquí solo se entra, se sube, se baja y se guarda en el equipo; los turnos,
/// las versiones y el tablero los lleva la interfaz (ui/src/nube.ts). No hay servidor propio: todo vive en el Drive de quien comparte.
/// </summary>
public partial class MainWindow
{
    private GoogleAccount? google;
    private DriveFiles? drive;

    private GoogleAccount Google => google ??= new GoogleAccount(Selftest
        ? Path.Combine(Path.GetDirectoryName(Path.GetFullPath(arguments[3]))!, "google.json")
        : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Prime Cut Pro", "google.json"), Selftest);

    private DriveFiles Drive => drive ??= new DriveFiles(Google);

    private object CloudStatus() => new { disponible = Google.Available && !Headless, cuenta = Google.Person };

    private static string Text(JsonElement root, string name) => root.GetProperty(name).GetString() ?? "";

    private static string? Maybe(JsonElement root, string name) => root.TryGetProperty(name, out var given) && given.ValueKind == JsonValueKind.String ? given.GetString() : null;

    private static string[] Texts(JsonElement root, string name) => [.. root.GetProperty(name).EnumerateArray().Select(e => e.GetString() ?? "")];

    /// <summary>Las órdenes «nube…» y «tablero…» de la interfaz; falso si no es una de ellas.</summary>
    private async Task<(bool Known, object? Result)> CloudAsync(string kind, JsonElement root)
    {
        var stop = closing.Token;
        switch (kind)
        {
            case "nubeEstado":
                return (true, CloudStatus());
            case "nubeEntrar":
                await Google.SignInAsync(() => Drive.WhoAsync(stop), stop);
                BringToFront();
                return (true, CloudStatus());
            case "nubeCancelar":
                Google.Cancel();
                return (true, null);
            case "nubeSalir":
                await Google.SignOutAsync();
                return (true, CloudStatus());
            case "nubeElegir":
            {
                var picked = await Google.PickAsync([.. Texts(root, "archivos").Select(DriveFiles.Id)], () => Drive.WhoAsync(stop), stop);
                BringToFront();
                return (true, picked);
            }
            case "nubeVer":
                // La carpeta compartida o, con «video», la página del video que ve el cliente.
                if (!Selftest) Process.Start(new ProcessStartInfo(Maybe(root, "video") is { } video ? $"https://drive.google.com/file/d/{DriveFiles.Id(video)}/view" : $"https://drive.google.com/drive/folders/{DriveFiles.Id(Text(root, "carpeta"))}") { UseShellExecute = true });
                return (true, null);

            case "nubeCarpeta":
                return (true, await Drive.FolderAsync(Text(root, "nombre"), Maybe(root, "dentro"), stop));
            case "nubeMeta":
            {
                var files = await Drive.MetaAsync(Texts(root, "archivos"), stop);
                return (true, new { ahora = Drive.Now, archivos = files });
            }
            case "nubeLeer":
            {
                var text = await Drive.ReadAsync(Text(root, "archivo"), stop);
                return (true, new { ahora = Drive.Now, texto = text });
            }
            case "nubeEscribir":
            {
                var file = Maybe(root, "archivo");
                var (id, hash) = await Drive.WriteAsync(file, file is null ? Text(root, "carpeta") : null, Text(root, "nombre"), Text(root, "texto"), stop);
                return (true, new { id, huella = hash, ahora = Drive.Now });
            }
            case "nubePublicar":
                await Drive.PublishAsync(Text(root, "archivo"), stop);
                return (true, null);
            case "nubeComentarios":
                return (true, await Drive.CommentsAsync(Text(root, "archivo"), stop));
            case "nubeElegirVideo":
            {
                if (Selftest) return (true, Path.GetFullPath(arguments[4]));
                var dialog = new Microsoft.Win32.OpenFileDialog { Filter = VideoFilter };
                return (true, dialog.ShowDialog(this) == true ? dialog.FileName : null);
            }
            case "nubeSubir":
            {
                var path = Text(root, "ruta");
                if (!File.Exists(path)) throw new InvalidOperationException($"Falta «{Path.GetFileName(path)}» en este equipo.");
                return (true, await Drive.UploadAsync(path, ProjectFiles.SafeName(Text(root, "nombre")), Maybe(root, "carpeta"), Maybe(root, "encima"), CloudProgress(), stop));
            }
            case "nubeBajar":
            {
                // Los medios de lo compartido, cada carpeta de Drive en la suya. Lo que ya se bajó no se vuelve a bajar: un medio no cambia.
                var path = Path.Combine(CloudFolder, DriveFiles.Id(Text(root, "carpeta")), "Medios", ProjectFiles.SafeName(Text(root, "nombre")));
                return (true, File.Exists(path) || await Drive.DownloadAsync(Text(root, "archivo"), path, CloudProgress(), stop) ? path : null);
            }

            case "nubePersonas":
                return (true, await Drive.PeopleAsync(Text(root, "carpeta"), stop));
            case "nubeInvitar":
            {
                var mail = Text(root, "correo").Trim();
                if (!MailAddress.TryCreate(mail, out var address) || address.Address != mail) throw new ArgumentException("Escribe un correo válido.");
                await Drive.InviteAsync(Text(root, "carpeta"), mail, Text(root, "papel"), Text(root, "mensaje"), stop);
                return (true, await Drive.PeopleAsync(Text(root, "carpeta"), stop));
            }
            case "nubePapel":
                await Drive.ChangeAsync(Text(root, "carpeta"), Text(root, "persona"), Text(root, "papel"), stop);
                return (true, await Drive.PeopleAsync(Text(root, "carpeta"), stop));
            case "nubeQuitar":
                await Drive.RemoveAsync(Text(root, "carpeta"), Text(root, "persona"), stop);
                return (true, await Drive.PeopleAsync(Text(root, "carpeta"), stop));

            case "nubeVinculo":
                return (true, projects.Link(Text(root, "project")));
            case "nubeVincular":
                projects.SetLink(Text(root, "project"), root.GetProperty("vinculo") is { ValueKind: JsonValueKind.Object } link ? link.GetRawText() : null);
                return (true, null);
            case "nubeVinculos":
                return (true, projects.Linked());
            case "nubeProyecto":
                return (true, projects.Add(Text(root, "nombre"), root.GetProperty("project")));

            case "tableros":
                return (true, projects.Boards());
            case "tableroGuardar":
                projects.SaveBoard(Text(root, "tablero"), root.GetProperty("datos") is { ValueKind: JsonValueKind.Object } data ? data.GetRawText() : null);
                return (true, null);
        }
        return (false, null);
    }

    private string CloudFolder => Path.Combine(projects.Folder, "Compartidos");

    private Progress<double> CloudProgress() => new(value => Post(new { type = "work", key = "nube", value }));
}
