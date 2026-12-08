// Los diálogos de Windows (abrir, guardar, elegir carpeta) hechos con los de macOS (osascript).
using PrimeCut.Mac;

namespace Microsoft.Win32
{
    public abstract class FileDialog
    {
        /// <summary>Como en Windows: «Videos|*.mp4;*.mov|Todos|*.*».</summary>
        public string Filter { get; set; } = "";
        public string Title { get; set; } = "";
        public string FileName { get; set; } = "";
        public string[] FileNames { get; protected set; } = [];
        public string InitialDirectory { get; set; } = "";
        public string DefaultExt { get; set; } = "";
        public bool CheckFileExists { get; set; } = true;
        public bool AddExtension { get; set; } = true;
        public bool OverwritePrompt { get; set; } = true;
        public int FilterIndex { get; set; } = 1;

        /// <summary>Las extensiones del primer filtro (sin «*.*»): las que se pueden elegir.</summary>
        protected string[] Extensions()
        {
            var parts = Filter.Split('|');
            return parts.Length < 2
                ? []
                : [.. parts[1].Split(';').Select(p => p.Trim().TrimStart('*').TrimStart('.')).Where(p => p.Length > 0 && p != "*")];
        }

        public abstract bool? ShowDialog(object? owner = null);
    }

    public sealed class OpenFileDialog : FileDialog
    {
        public bool Multiselect { get; set; }

        public override bool? ShowDialog(object? owner = null)
        {
            var chosen = MacSystem.ChooseFiles(Title, InitialDirectory, Extensions(), Multiselect);
            if (chosen.Length == 0) return false;
            FileNames = chosen;
            FileName = chosen[0];
            return true;
        }
    }

    public sealed class SaveFileDialog : FileDialog
    {
        public override bool? ShowDialog(object? owner = null)
        {
            var chosen = MacSystem.ChooseSaveFile(Title, InitialDirectory, FileName);
            if (chosen is null) return false;
            var extension = Extensions().FirstOrDefault();
            if (AddExtension && extension is not null && !chosen.EndsWith("." + extension, StringComparison.OrdinalIgnoreCase))
                chosen += "." + extension;
            FileName = chosen;
            FileNames = [chosen];
            return true;
        }
    }

    public sealed class OpenFolderDialog
    {
        public string Title { get; set; } = "";
        public string InitialDirectory { get; set; } = "";
        public string FolderName { get; private set; } = "";

        public bool? ShowDialog(object? owner = null)
        {
            var chosen = MacSystem.ChooseFolder(Title, InitialDirectory);
            if (chosen is null) return false;
            FolderName = chosen;
            return true;
        }
    }
}
