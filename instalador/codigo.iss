[Code]
const
  EXE = '\Prime Cut Pro.exe';
  DESINSTALAR = 'Software\Microsoft\Windows\CurrentVersion\Uninstall\';
  MARCA = '.viejo-';
  ES_ENLACE = $400;

var
  Escritorio: TNewCheckBox;
  // Lo que había antes, con otro nombre hasta que todo termina bien.
  Apartados: TStringList;
  Sufijo: String;
  Terminada: Boolean;
  CarpetaVieja: String;

function GetFileAttributes(Ruta: String): DWORD;
  external 'GetFileAttributesW@kernel32.dll stdcall';

// ---------- Carpetas ----------

// Donde la buscan las guías, la extensión de Claude y las IA ya conectadas, se instale donde se instale.
function CarpetaDeSiempre: String;
begin
  #ifdef Prueba
  Result := ExpandConstant('{%PRIMECUT_PRUEBA_CARPETA|{localappdata}\Programs\Prime Cut Pro (prueba)}');
  #else
  Result := ExpandConstant('{localappdata}\Programs\Prime Cut Pro');
  #endif
end;

function MismaCarpeta(const Una, Otra: String): Boolean;
begin
  Result := CompareText(RemoveBackslash(Una), RemoveBackslash(Otra)) = 0;
end;

function EsEnlace(const Ruta: String): Boolean;
var
  Que: DWORD;
begin
  Que := GetFileAttributes(Ruta);
  Result := (Que <> $FFFFFFFF) and (Que and ES_ENLACE <> 0);
end;

// Dónde está instalada ahora: con este instalador o con el de las versiones 1.9.0 y anteriores.
function CarpetaInstalada: String;
begin
  Result := '';
  if not RegQueryStringValue(HKCU, DESINSTALAR + '{#Id}_is1', 'InstallLocation', Result) then
    #ifndef Prueba
    if not RegQueryStringValue(HKCU, DESINSTALAR + 'PrimeCutPro', 'InstallLocation', Result) then
    #endif
      Result := '';
  Result := RemoveBackslash(Result);
end;

function CarpetaInicial(Param: String): String;
begin
  Result := CarpetaInstalada;
  if (Result = '') or not DirExists(Result) then Result := CarpetaDeSiempre;
end;

// ---------- Apartar lo anterior ----------

function EnUso(const Archivo: String): Boolean;
var
  F: TFileStream;
begin
  Result := False;
  if not FileExists(Archivo) then Exit;
  try
    F := TFileStream.Create(Archivo, fmOpenReadWrite or fmShareExclusive);
    F.Free;
  except
    Result := True;
  end;
end;

// Windows deja cambiar el nombre de un programa aunque se esté usando; sobrescribirlo, no.
procedure Apartar(const Ruta: String);
begin
  if RenameFile(Ruta, Ruta + Sufijo) then Apartados.Add(Ruta);
end;

procedure ApartarActual;
var
  Ruta: String;
begin
  Ruta := ExpandConstant(CurrentFileName);
  if FileExists(Ruta) then Apartar(Ruta);
end;

procedure Borrar(const Ruta: String);
begin
  if DirExists(Ruta) then DelTree(Ruta, True, True, True)
  else if FileExists(Ruta) then DeleteFile(Ruta);
end;

// Lo que siguiera en uso la vez anterior se quita ahora.
procedure QuitarApartados(const Carpeta: String);
var
  F: TFindRec;
begin
  if not FindFirst(Carpeta + '\*', F) then Exit;
  try
    repeat
      if (F.Name <> '.') and (F.Name <> '..') then begin
        if (Length(F.Name) > 15) and (Copy(F.Name, Length(F.Name) - 14, 7) = MARCA) then Borrar(Carpeta + '\' + F.Name)
        else if (F.Attributes and FILE_ATTRIBUTE_DIRECTORY <> 0) and (F.Attributes and ES_ENLACE = 0) then QuitarApartados(Carpeta + '\' + F.Name);
      end;
    until not FindNext(F);
  finally
    FindClose(F);
  end;
end;

// Al cambiar de carpeta, el Node va con la aplicación: los programas de IA conectados lo buscan a su lado.
procedure LlevarNode(const Desde, Hasta: String);
begin
  if not FileExists(Desde + '\node\node.exe') or FileExists(Hasta + '\node\node.exe') then Exit;
  ForceDirectories(Hasta + '\node');
  // En otro disco no se puede mover: se copia.
  if not RenameFile(Desde + '\node\node.exe', Hasta + '\node\node.exe') then CopyFile(Desde + '\node\node.exe', Hasta + '\node\node.exe', True);
end;

// Al cambiar de carpeta, la copia de la anterior: solo lo que pone el instalador, nada que se haya añadido.
procedure QuitarCopia(const Carpeta: String);
var
  Piezas: TStringList;
  I: Integer;
begin
  if not FileExists(Carpeta + EXE) then Exit;
  Piezas := TStringList.Create;
  try
    Piezas.Delimiter := '|';
    Piezas.StrictDelimiter := True;
    Piezas.DelimitedText := '{#Piezas}|{#Librerias}|node|ffmpeg.exe|ffprobe.exe|FFmpeg-LICENSE.txt|desinstalar.ps1|unins000.exe|unins000.dat|unins000.msg';
    for I := 0 to Piezas.Count - 1 do
      if Piezas[I] <> '' then Borrar(Carpeta + '\' + Piezas[I]);
  finally
    Piezas.Free;
  end;
  QuitarApartados(Carpeta);
  RemoveDir(Carpeta);
end;

// ---------- El asistente ----------

// Las versiones 1.9.0 y anteriores se actualizan pidiendo al instalador que se desempaquete (/C /T:carpeta) y ejecutando
// el instalar.ps1 que encuentren dentro. Se les da uno que abre este mismo instalador en silencio.
function InitializeSetup: Boolean;
var
  I: Integer;
  Pedido: Boolean;
  Carpeta: String;
begin
  Result := True;
  Apartados := TStringList.Create;
  Sufijo := MARCA + GetDateTimeString('ddhhnnss', #0, #0);
  Pedido := False;
  for I := 1 to ParamCount do begin
    if CompareText(ParamStr(I), '/C') = 0 then Pedido := True;
    if CompareText(Copy(ParamStr(I), 1, 3), '/T:') = 0 then Carpeta := Copy(ParamStr(I), 4, 1000);
  end;
  if not Pedido or (Carpeta = '') then Exit;
  Result := False;
  ForceDirectories(Carpeta);
  ExtractTemporaryFile('instalar.ps1');
  CopyFile(ExpandConstant('{tmp}\instalar.ps1'), Carpeta + '\instalar.ps1', False);
  SaveStringsToUTF8File(Carpeta + '\instalador.txt', [ExpandConstant('{srcexe}')], False);
  // Comprueban que esté, aunque ya no se use.
  SaveStringToFile(Carpeta + '\app.zip', '-', False);
end;

procedure InitializeWizard;
begin
  CarpetaVieja := CarpetaInstalada;
  Escritorio := TNewCheckBox.Create(WizardForm);
  Escritorio.Parent := WizardForm.SelectDirPage;
  Escritorio.Left := WizardForm.DirEdit.Left;
  Escritorio.Top := WizardForm.DirEdit.Top + WizardForm.DirEdit.Height + ScaleY(14);
  Escritorio.Width := WizardForm.SelectDirPage.Width - Escritorio.Left;
  Escritorio.Height := ScaleY(21);
  Escritorio.Caption := ExpandConstant('{cm:CreateDesktopIcon}');
  Escritorio.Checked := GetPreviousData('escritorio', '1') = '1';
end;

// Detrás de la carpeta ya no hay más preguntas.
procedure CurPageChanged(Pagina: Integer);
begin
  if Pagina = wpSelectDir then WizardForm.NextButton.Caption := SetupMessage(msgButtonInstall);
end;

procedure RegisterPreviousData(Clave: Integer);
begin
  if Escritorio.Checked then SetPreviousData(Clave, 'escritorio', '1')
  else SetPreviousData(Clave, 'escritorio', '0');
end;

function QuiereEscritorio: Boolean;
begin
  Result := Escritorio.Checked;
end;

function SePuedeEscribir(const Carpeta: String): Boolean;
var
  Nueva: Boolean;
begin
  Nueva := not DirExists(Carpeta);
  Result := ForceDirectories(Carpeta) and SaveStringToFile(Carpeta + '\.primecut-prueba', '', False);
  DeleteFile(Carpeta + '\.primecut-prueba');
  if Nueva then RemoveDir(Carpeta);
end;

function NextButtonClick(Pagina: Integer): Boolean;
begin
  Result := True;
  if (Pagina <> wpSelectDir) or SePuedeEscribir(RemoveBackslash(WizardDirValue)) then Exit;
  Result := False;
  SuppressibleMsgBox(ExpandConstant('{cm:SinPermiso}'), mbError, MB_OK, IDOK);
end;

function SigueAbierto(const Programa: String): Boolean;
var
  Vueltas: Integer;
begin
  Vueltas := 0;
  Result := False;
  while EnUso(Programa) do begin
    if WizardSilent then begin
      // Al actualizar solo, la ventana puede tardar unos segundos en cerrarse del todo.
      Vueltas := Vueltas + 1;
      Result := Vueltas > 40;
      Sleep(500);
    end
    else Result := MsgBox(ExpandConstant('{cm:Abierto}'), mbError, MB_RETRYCANCEL) <> IDRETRY;
    if Result then Exit;
  end;
end;

function PrepareToInstall(var HayQueReiniciar: Boolean): String;
begin
  Result := '';
  if SigueAbierto(ExpandConstant('{app}') + EXE) then Result := ExpandConstant('{cm:Abierto}')
  else if (CarpetaVieja <> '') and SigueAbierto(CarpetaVieja + EXE) then Result := ExpandConstant('{cm:Abierto}');
end;

procedure AntesDeInstalar;
var
  Carpeta: String;
begin
  Carpeta := ExpandConstant('{app}');
  // Vuelve a la carpeta de siempre: deja de ser un enlace a la otra.
  if MismaCarpeta(Carpeta, CarpetaDeSiempre) and EsEnlace(CarpetaDeSiempre) then RemoveDir(CarpetaDeSiempre);
  if not FileExists(Carpeta + EXE) then Exit;
  QuitarApartados(Carpeta);
  // La interfaz se cambia entera: sus archivos tienen otro nombre en cada versión.
  if DirExists(Carpeta + '\ui') then Apartar(Carpeta + '\ui');
end;

procedure PonerEnlace;
var
  Codigo: Integer;
begin
  if MismaCarpeta(ExpandConstant('{app}'), CarpetaDeSiempre) then Exit;
  if EsEnlace(CarpetaDeSiempre) then RemoveDir(CarpetaDeSiempre);
  if DirExists(CarpetaDeSiempre) then Exit;
  ForceDirectories(ExtractFileDir(CarpetaDeSiempre));
  Exec(ExpandConstant('{cmd}'), '/C mklink /J "' + CarpetaDeSiempre + '" "' + ExpandConstant('{app}') + '"', '', SW_HIDE, ewWaitUntilTerminated, Codigo);
end;

procedure AvisarSiFaltaWebView;
var
  Codigo: Integer;
  Clave: String;
begin
  // Viene con Windows 11; en algún Windows 10 puede faltar.
  Clave := 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';
  if RegKeyExists(HKLM, 'SOFTWARE\WOW6432Node\' + Clave) or RegKeyExists(HKLM, 'SOFTWARE\' + Clave) or RegKeyExists(HKCU, 'Software\' + Clave) then Exit;
  if SuppressibleMsgBox(ExpandConstant('{cm:SinWebView}'), mbConfirmation, MB_YESNO, IDNO) = IDYES then
    ShellExec('open', 'https://developer.microsoft.com/microsoft-edge/webview2/', '', '', SW_SHOWNORMAL, ewNoWait, Codigo);
end;

procedure DespuesDeInstalar;
var
  I: Integer;
  Carpeta: String;
begin
  Terminada := True;
  Carpeta := ExpandConstant('{app}');
  for I := 0 to Apartados.Count - 1 do
    if FileExists(Apartados[I]) or DirExists(Apartados[I]) then Borrar(Apartados[I] + Sufijo)
    else RenameFile(Apartados[I] + Sufijo, Apartados[I]);
  DeleteFile(Carpeta + '\desinstalar.ps1');
  #ifndef Prueba
  RegDeleteKeyIncludingSubkeys(HKCU, DESINSTALAR + 'PrimeCutPro');
  #endif
  if (CarpetaVieja <> '') and not MismaCarpeta(CarpetaVieja, Carpeta) and not EsEnlace(CarpetaVieja)
    and (Pos(Lowercase(AddBackslash(CarpetaVieja)), Lowercase(Carpeta)) <> 1) then begin
    LlevarNode(CarpetaVieja, Carpeta);
    QuitarCopia(CarpetaVieja);
  end;
  PonerEnlace;
  #ifndef Prueba
  AvisarSiFaltaWebView;
  #endif
end;

procedure CurStepChanged(Paso: TSetupStep);
begin
  if Paso = ssInstall then AntesDeInstalar;
  if Paso = ssPostInstall then DespuesDeInstalar;
end;

// Si no llegó al final, queda la versión que había. Inno ya quitó lo nuevo.
procedure DeinitializeSetup;
var
  I: Integer;
begin
  if Terminada or (Apartados = nil) then Exit;
  for I := Apartados.Count - 1 downto 0 do begin
    Borrar(Apartados[I]);
    RenameFile(Apartados[I] + Sufijo, Apartados[I]);
  end;
end;

// ---------- Quitar el programa ----------

function InitializeUninstall: Boolean;
begin
  Result := True;
  while Result and EnUso(ExpandConstant('{app}') + EXE) do
    Result := not UninstallSilent and (MsgBox(ExpandConstant('{cm:Abierto}'), mbError, MB_RETRYCANCEL) = IDRETRY);
end;

procedure CurUninstallStepChanged(Paso: TUninstallStep);
begin
  if Paso = usUninstall then QuitarApartados(ExpandConstant('{app}'));
  if (Paso = usPostUninstall) and EsEnlace(CarpetaDeSiempre) and not FileExists(CarpetaDeSiempre + EXE) then RemoveDir(CarpetaDeSiempre);
end;