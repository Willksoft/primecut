// Las claves de los proveedores de IA (agente.json) en Windows van cifradas con DPAPI, ligadas a la cuenta. En Mac se
// cifran con AES-GCM y una clave aleatoria que solo puede leer la persona (permisos 600) en su carpeta de la aplicación:
// copiar agente.json a otro equipo no sirve sin esa clave.
namespace System.Security.Cryptography
{
    public enum DataProtectionScope { CurrentUser, LocalMachine }

    public static class ProtectedData
    {
        private const int NonceSize = 12;
        private const int TagSize = 16;

        private static string KeyFile => Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Prime Cut Pro", "clave-local");

        private static byte[] Key()
        {
            var file = KeyFile;
            if (File.Exists(file)) return File.ReadAllBytes(file);
            Directory.CreateDirectory(Path.GetDirectoryName(file)!);
            var key = RandomNumberGenerator.GetBytes(32);
            File.WriteAllBytes(file, key);
            if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(file, UnixFileMode.UserRead | UnixFileMode.UserWrite);
            return key;
        }

        public static byte[] Protect(byte[] data, byte[]? entropy, DataProtectionScope scope)
        {
            var nonce = RandomNumberGenerator.GetBytes(NonceSize);
            var sealedData = new byte[data.Length];
            var tag = new byte[TagSize];
            using var aes = new AesGcm(Key(), TagSize);
            aes.Encrypt(nonce, data, sealedData, tag, entropy);
            return [.. nonce, .. tag, .. sealedData];
        }

        public static byte[] Unprotect(byte[] data, byte[]? entropy, DataProtectionScope scope)
        {
            if (data.Length < NonceSize + TagSize) throw new CryptographicException("Dato cifrado incompleto.");
            var plain = new byte[data.Length - NonceSize - TagSize];
            using var aes = new AesGcm(Key(), TagSize);
            aes.Decrypt(data.AsSpan(0, NonceSize), data.AsSpan(NonceSize + TagSize), data.AsSpan(NonceSize, TagSize), plain, entropy);
            return plain;
        }
    }
}
