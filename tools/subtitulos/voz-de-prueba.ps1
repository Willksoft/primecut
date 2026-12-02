param([string]$Folder)
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice('Microsoft Helena Desktop')
$lines = @(
  'Hola, bienvenidos a mi canal.',
  'Hoy vamos a aprender a editar videos desde el principio.',
  'Primero importamos el archivo y después cortamos las partes que sobran.',
  'Luego añadimos música de fondo y bajamos el volumen cuando alguien habla.',
  'También podemos poner un título al comienzo y subtítulos en la parte de abajo.',
  'Si grabaste con dos cámaras, el programa las sincroniza usando el sonido.',
  'Al final exportamos el resultado en el formato que más nos convenga.',
  'Gracias por ver este video y nos vemos la próxima semana.'
)
$i = 0
foreach ($l in $lines) {
  $i++
  $s.SetOutputToWaveFile((Join-Path $Folder "frase$i.wav"))
  $s.Speak($l)
  $s.SetOutputToNull()
}
$s.Dispose()
$lines | Set-Content -Encoding UTF8 (Join-Path $Folder 'frases.txt')
