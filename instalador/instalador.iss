; Instalador de Prime Cut Pro para Windows, con Inno Setup 6.7 o posterior (https://jrsoftware.org/isinfo.php).
; No se compila a mano: lo hace crear.ps1, que le pasa la carpeta de la aplicación, la versión y FFmpeg.
;
;   App       carpeta con la aplicación generada          Version   la de la aplicación, como 1.9.1
;   Piezas    lo que hay en esa carpeta, separado por |   Salida    carpeta donde queda el instalador
;   FFmpeg    carpeta con ffmpeg.exe, ffprobe.exe y .dll  Licencia  la licencia de FFmpeg
;   Librerias los nombres de esas .dll, separados por |
;   Prueba    (opcional) instalador de pruebas: con otra identidad, sin accesos directos y sin comprimir

#ifndef App
  #error Usa crear.ps1
#endif

#ifndef Librerias
  #define Librerias ""
#endif

#ifdef Prueba
  #define Id "PrimeCutProPrueba"
  #define Archivo "PrimeCutPro-Prueba"
  #define Compresion "none"
#else
  #define Id "PrimeCutPro"
  #define Archivo "PrimeCutPro-Setup"
  #define Compresion "lzma2/max"
#endif

[Setup]
; De aquí sale la clave de «Aplicaciones instaladas» (PrimeCutPro_is1), que lee Updates.cs. No cambiarla.
AppId={#Id}
AppName=Prime Cut Pro
AppVersion={#Version}
AppVerName=Prime Cut Pro {#Version}
AppPublisher=Willksoft
AppPublisherURL=https://primecutpro.app
AppSupportURL=https://primecutpro.app/docs
VersionInfoVersion={#Version}
VersionInfoDescription=Prime Cut Pro
UninstallDisplayName=Prime Cut Pro
UninstallDisplayIcon={app}\Prime Cut Pro.exe

; Solo para quien lo instala: no pide permisos de administrador.
PrivilegesRequired=lowest
; Hay quien tiene su carpeta de usuario en otro disco con un enlace, y la de siempre puede serlo (PonerEnlace).
RedirectionGuard=no
DefaultDirName={code:CarpetaInicial}
DirExistsWarning=no
MinVersion=10.0
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible

; Bienvenida, carpeta, progreso y final.
DisableWelcomePage=no
DisableDirPage=no
DisableProgramGroupPage=yes
DisableReadyPage=yes
ShowLanguageDialog=no
; Ni cerrar los programas de nadie (la IA puede estar usando el Node de la carpeta) ni pedir que se reinicie.
CloseApplications=no
RestartIfNeededByRun=no

WizardStyle=modern dynamic windows11
SetupIconFile={#SourcePath}\..\src\PrimeCut.App\PrimeCut.ico
WizardImageFile={#SourcePath}\imagenes\lado.png,{#SourcePath}\imagenes\lado-grande.png
WizardSmallImageFile={#SourcePath}\imagenes\logo.png

OutputDir={#Salida}
OutputBaseFilename={#Archivo}
Compression={#Compresion}
SolidCompression=yes
LZMAUseSeparateProcess=yes
LZMANumBlockThreads=4

[Languages]
; El primero es el que sale en un Windows que no esté en ninguno de los dos.
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[Messages]
en.WelcomeLabel2=This will install [name/ver] on your computer.%n%nYour projects and videos are not touched.
es.WelcomeLabel2=Se va a instalar [name/ver] en tu equipo.%n%nTus proyectos y videos no se tocan.
es.WelcomeLabel1=Bienvenido al asistente de instalación de [name]
; El español de Inno trata de usted; la aplicación, de tú.
es.ClickNext=Pulsa Siguiente para continuar o Cancelar para salir.
es.WizardSelectDir=Carpeta de destino
es.SelectDirLabel3=[name] se va a instalar en esta carpeta.
es.SelectDirBrowseLabel=Para instalarlo en otra, pulsa Examinar.
es.BrowseDialogLabel=Elige una carpeta y pulsa Aceptar.
es.DiskSpaceMBLabel=Hacen falta al menos [mb] MB libres en el disco.
es.DiskSpaceGBLabel=Hacen falta al menos [gb] GB libres en el disco.
es.DiskSpaceWarningTitle=No hay espacio suficiente
es.DiskSpaceWarning=Hacen falta al menos %1 KB libres y en ese disco hay %2 KB.%n%n¿Continuar de todas formas?
es.WizardPreparing=Preparando la instalación
es.PreparingDesc=Se está preparando todo para instalar [name].
es.CannotContinue=No se puede continuar. Pulsa Cancelar para salir.
es.InstallingLabel=Espera mientras se instala [name].
es.FinishedHeadingLabel=[name] ya está instalado
es.FinishedLabel=Ábrelo cuando quieras desde el menú Inicio.
es.FinishedLabelNoIcons=Ábrelo cuando quieras desde el menú Inicio.
es.ClickFinish=Pulsa Finalizar para salir.
es.ExitSetupTitle=Salir del instalador
es.ExitSetupMessage=La instalación no ha terminado.%n%n¿Salir de todas formas?
es.ConfirmUninstall=¿Quitar %1 de este equipo?%n%nTus proyectos y videos no se tocan.
es.UninstallStatusLabel=Espera mientras se quita %1.
es.UninstalledAll=%1 se ha quitado.
; Desde esa pantalla ya se instala.
en.SelectDirBrowseLabel=To install it in another folder, click Browse.

[CustomMessages]
en.Abrir=Launch Prime Cut Pro
es.Abrir=Abrir Prime Cut Pro
en.Abierto=Prime Cut Pro is open. Save your project, close it and press Retry.
es.Abierto=Prime Cut Pro está abierto. Guarda tu proyecto, ciérralo y pulsa Reintentar.
en.SinPermiso=You cannot write to that folder. Choose another one, for example inside your user folder.
es.SinPermiso=En esa carpeta no se puede escribir. Elige otra, por ejemplo dentro de tu usuario.
en.SinWebView=Microsoft Edge WebView2, which draws the window, is missing.%n%nOpen the Microsoft page to install it?
es.SinWebView=Falta Microsoft Edge WebView2, que dibuja la ventana.%n%n¿Abrir la página de Microsoft para instalarlo?

[Files]
; Para las versiones 1.9.0 y anteriores al actualizarse: ver InitializeSetup. Va lo primero para no descomprimir el resto.
Source: "{#SourcePath}\puente.ps1"; DestName: "instalar.ps1"; Flags: dontcopy
Source: "{#App}\*"; DestDir: "{app}"; Excludes: "\node"; Flags: ignoreversion recursesubdirs createallsubdirs; BeforeInstall: ApartarActual
#ifdef FFmpeg
Source: "{#FFmpeg}\ffmpeg.exe"; DestDir: "{app}"; Flags: ignoreversion; BeforeInstall: ApartarActual
Source: "{#FFmpeg}\ffprobe.exe"; DestDir: "{app}"; Flags: ignoreversion; BeforeInstall: ApartarActual
Source: "{#FFmpeg}\*.dll"; DestDir: "{app}"; Flags: ignoreversion; BeforeInstall: ApartarActual
Source: "{#Licencia}"; DestDir: "{app}"; DestName: "FFmpeg-LICENSE.txt"; Flags: ignoreversion; BeforeInstall: ApartarActual
#endif

#ifndef Prueba
[Icons]
Name: "{autoprograms}\Prime Cut Pro"; Filename: "{app}\Prime Cut Pro.exe"; WorkingDir: "{app}"
Name: "{autodesktop}\Prime Cut Pro"; Filename: "{app}\Prime Cut Pro.exe"; WorkingDir: "{app}"; Check: QuiereEscritorio
#endif

[UninstallDelete]
; El que descargó la aplicación, o el que traían las versiones hasta la 1.9.
Type: filesandordirs; Name: "{app}\node"

[Run]
Filename: "{app}\Prime Cut Pro.exe"; Description: "{cm:Abrir}"; Flags: nowait postinstall skipifsilent

#include "codigo.iss"