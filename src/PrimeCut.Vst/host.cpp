// Anfitrión de plugins VST3 de Prime Cut Pro. Va en un proceso aparte: si un plugin se cuelga o revienta,
// el editor sigue en pie. Usa el SDK de VST 3 de Steinberg (MIT). Ver compilar.ps1.
//
//   primecut-vst scan    <plugin.vst3>                      efectos que trae el archivo
//   primecut-vst params  <trabajo>                          ajustes del plugin, con lo que valen ahora
//   primecut-vst process <trabajo> <entrada> <salida> <hz>  sonido en crudo: estéreo, float de 32 bits
//   primecut-vst edit    <trabajo> <estado-nuevo>           su propia ventana; al cerrarla se guarda
//
// El trabajo es un archivo de texto UTF-8, un dato por línea: «plugin <ruta>», «class <id>»,
// «state <archivo>», «param <id> <0 a 1>». Cada «plugin» empieza otro eslabón de la cadena.
// La respuesta es una línea que empieza por @@OK (con JSON) o por @@ERR (con un código).

#include <windows.h>
#include <shellapi.h>
#include <objbase.h>

#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "pluginterfaces/gui/iplugview.h"
#include "pluginterfaces/gui/iplugviewcontentscalesupport.h"
#include "pluginterfaces/vst/ivstaudioprocessor.h"
#include "pluginterfaces/vst/ivstcomponent.h"
#include "pluginterfaces/vst/ivsteditcontroller.h"
#include "pluginterfaces/vst/ivstprocesscontext.h"
#include "public.sdk/source/common/memorystream.h"
#include "public.sdk/source/vst/hosting/eventlist.h"
#include "public.sdk/source/vst/hosting/hostclasses.h"
#include "public.sdk/source/vst/hosting/module.h"
#include "public.sdk/source/vst/hosting/parameterchanges.h"
#include "public.sdk/source/vst/hosting/plugprovider.h"
#include "public.sdk/source/vst/hosting/processdata.h"
#include "public.sdk/source/vst/utility/stringconvert.h"

using namespace Steinberg;
using namespace Steinberg::Vst;

static const int BLOCK = 1024;

struct Failure
{
	std::string code;
};

static std::string utf8 (const wchar_t* text)
{
	int size = WideCharToMultiByte (CP_UTF8, 0, text, -1, nullptr, 0, nullptr, nullptr);
	std::string out (size > 0 ? size - 1 : 0, '\0');
	if (size > 1) WideCharToMultiByte (CP_UTF8, 0, text, -1, &out[0], size, nullptr, nullptr);
	return out;
}

static std::wstring wide (const std::string& text)
{
	int size = MultiByteToWideChar (CP_UTF8, 0, text.c_str (), -1, nullptr, 0);
	std::wstring out (size > 0 ? size - 1 : 0, L'\0');
	if (size > 1) MultiByteToWideChar (CP_UTF8, 0, text.c_str (), -1, &out[0], size);
	return out;
}

static std::string quoted (const std::string& text)
{
	std::string out = "\"";
	for (unsigned char c : text)
	{
		if (c == '"' || c == '\\') out += '\\', out += static_cast<char> (c);
		else if (c < 32)
		{
			char code[8];
			snprintf (code, sizeof code, "\\u%04x", c);
			out += code;
		}
		else out += static_cast<char> (c);
	}
	return out + "\"";
}

static std::string number (double value)
{
	char text[40];
	snprintf (text, sizeof text, "%.9g", value == value ? value : 0.0);
	return text;
}

static void answer (const std::string& json)
{
	printf ("\n@@OK %s\n", json.c_str ());
	fflush (stdout);
}

static FILE* openFile (const std::string& path, const wchar_t* mode)
{
	FILE* file = _wfopen (wide (path).c_str (), mode);
	if (!file) throw Failure {"io"};
	return file;
}

static std::vector<char> readAll (const std::string& path)
{
	FILE* file = openFile (path, L"rb");
	std::vector<char> data;
	char chunk[65536];
	size_t read;
	while ((read = fread (chunk, 1, sizeof chunk, file)) > 0) data.insert (data.end (), chunk, chunk + read);
	fclose (file);
	return data;
}

//--- El trabajo ------------------------------------------------------------------------------------

struct Slot
{
	std::string path, classId, state;
	std::map<ParamID, ParamValue> params;
};

static std::vector<Slot> readJob (const std::string& path)
{
	std::vector<char> data = readAll (path);
	std::string text (data.begin (), data.end ());
	std::vector<Slot> slots;
	size_t start = 0;
	while (start < text.size ())
	{
		size_t end = text.find ('\n', start);
		if (end == std::string::npos) end = text.size ();
		std::string line = text.substr (start, end - start);
		start = end + 1;
		if (!line.empty () && line.back () == '\r') line.pop_back ();
		size_t space = line.find (' ');
		if (space == std::string::npos) continue;
		std::string key = line.substr (0, space), value = line.substr (space + 1);
		if (key == "plugin") slots.push_back ({value, "", "", {}});
		else if (slots.empty ()) continue;
		else if (key == "class") slots.back ().classId = value;
		else if (key == "state") slots.back ().state = value;
		else if (key == "param")
		{
			unsigned long id = 0;
			double amount = 0;
			if (sscanf (value.c_str (), "%lu %lf", &id, &amount) == 2)
				slots.back ().params[static_cast<ParamID> (id)] = std::min (1.0, std::max (0.0, amount));
		}
	}
	if (slots.empty ()) throw Failure {"job"};
	return slots;
}

//--- Un plugin cargado -----------------------------------------------------------------------------

struct Plugin
{
	VST3::Hosting::Module::Ptr module;
	IPtr<PlugProvider> provider;
	IPtr<IComponent> component;
	IPtr<IEditController> controller;
	std::string name;

	void load (const Slot& slot)
	{
		std::string error;
		module = VST3::Hosting::Module::create (slot.path, error);
		if (!module) throw Failure {"load"};
		auto factory = module->getFactory ();
		for (auto& info : factory.classInfos ())
		{
			if (info.category () != kVstAudioEffectClass) continue;
			if (!slot.classId.empty () && info.ID ().toString () != slot.classId) continue;
			provider = owned (new PlugProvider (factory, info, true));
			if (!provider->initialize ()) throw Failure {"load"};
			component = provider->getComponentPtr ();
			controller = provider->getControllerPtr ();
			name = info.name ();
			break;
		}
		if (!component) throw Failure {"class"};
		restore (slot.state);
		if (controller)
			for (auto& param : slot.params) controller->setParamNormalized (param.first, param.second);
	}

	/** El estado guardado: «PCV1», y dos bloques con su tamaño: el del procesador y el de la ventana. */
	void restore (const std::string& path)
	{
		if (path.empty ()) return;
		std::vector<char> data = readAll (path);
		if (data.size () < 8 || memcmp (data.data (), "PCV1", 4) != 0) return;
		size_t at = 4;
		auto block = [&] () -> std::vector<char> {
			if (at + 4 > data.size ()) return {};
			uint32 size = 0;
			memcpy (&size, data.data () + at, 4);
			at += 4;
			if (size > data.size () - at) return {};
			std::vector<char> out (data.begin () + at, data.begin () + at + size);
			at += size;
			return out;
		};
		std::vector<char> own = block (), view = block ();
		if (!own.empty ())
		{
			MemoryStream forProcessor (own.data (), static_cast<TSize> (own.size ()));
			component->setState (&forProcessor);
			if (controller)
			{
				MemoryStream forController (own.data (), static_cast<TSize> (own.size ()));
				controller->setComponentState (&forController);
			}
		}
		if (controller && !view.empty ())
		{
			MemoryStream stream (view.data (), static_cast<TSize> (view.size ()));
			controller->setState (&stream);
		}
	}

	void save (const std::string& path)
	{
		MemoryStream own, view;
		component->getState (&own);
		if (controller) controller->getState (&view);
		FILE* file = openFile (path, L"wb");
		fwrite ("PCV1", 1, 4, file);
		for (MemoryStream* stream : {&own, &view})
		{
			uint32 size = static_cast<uint32> (stream->getSize ());
			fwrite (&size, 4, 1, file);
			if (size) fwrite (stream->getData (), 1, size, file);
		}
		fclose (file);
	}
};

//--- Procesar --------------------------------------------------------------------------------------

struct Runner
{
	Plugin& plugin;
	FUnknownPtr<IAudioProcessor> processor;
	HostProcessData data;
	ParameterChanges changes, results;
	EventList events, outEvents;
	ProcessContext context {};
	bool pending = true;

	Runner (Plugin& plugin) : plugin (plugin), processor (plugin.component.get ()) {}

	void start (double rate, const std::map<ParamID, ParamValue>& params)
	{
		IComponent& component = *plugin.component;
		if (!processor || processor->canProcessSampleSize (kSample32) != kResultTrue) throw Failure {"format"};
		int32 inputs = component.getBusCount (kAudio, kInput), outputs = component.getBusCount (kAudio, kOutput);
		if (inputs < 1 || outputs < 1) throw Failure {"effect"};

		std::vector<SpeakerArrangement> in (inputs), out (outputs);
		for (int32 i = 0; i < inputs; i++) processor->getBusArrangement (kInput, i, in[i]);
		for (int32 i = 0; i < outputs; i++) processor->getBusArrangement (kOutput, i, out[i]);
		in[0] = out[0] = SpeakerArr::kStereo;
		// Si no admite estéreo se queda con lo suyo (mono): el sonido se reparte al leer y al escribir.
		processor->setBusArrangements (in.data (), inputs, out.data (), outputs);
		component.activateBus (kAudio, kInput, 0, true);
		component.activateBus (kAudio, kOutput, 0, true);

		ProcessSetup setup {kOffline, kSample32, BLOCK, rate};
		if (processor->setupProcessing (setup) != kResultOk) throw Failure {"format"};
		if (component.setActive (true) != kResultOk) throw Failure {"format"};
		processor->setProcessing (true);
		if (!data.prepare (component, BLOCK, kSample32)) throw Failure {"format"};

		int32 index = 0;
		for (auto& param : params)
		{
			IParamValueQueue* queue = changes.addParameterData (param.first, index);
			int32 point = 0;
			if (queue) queue->addPoint (0, param.second, point);
		}
		context.sampleRate = rate;
		context.tempo = 120;
		context.timeSigNumerator = context.timeSigDenominator = 4;
		context.state = ProcessContext::kPlaying | ProcessContext::kTempoValid | ProcessContext::kTimeSigValid;
		data.processMode = kOffline;
		data.processContext = &context;
		data.inputEvents = &events;
		data.outputEvents = &outEvents;
		data.outputParameterChanges = &results;
	}

	/** `audio` es estéreo entrelazado; se cambia en el sitio. */
	void run (float* audio, int32 frames)
	{
		AudioBusBuffers& in = data.inputs[0];
		AudioBusBuffers& out = data.outputs[0];
		for (int32 bus = 0; bus < data.numInputs; bus++)
			for (int32 c = 0; c < data.inputs[bus].numChannels; c++)
				memset (data.inputs[bus].channelBuffers32[c], 0, sizeof (float) * BLOCK);
		for (int32 i = 0; i < frames; i++)
		{
			float left = audio[i * 2], right = audio[i * 2 + 1];
			if (in.numChannels == 1) in.channelBuffers32[0][i] = (left + right) * 0.5f;
			else if (in.numChannels > 1) in.channelBuffers32[0][i] = left, in.channelBuffers32[1][i] = right;
		}
		for (int32 c = 0; c < out.numChannels; c++) memset (out.channelBuffers32[c], 0, sizeof (float) * BLOCK);
		in.silenceFlags = 0;
		data.numSamples = frames;
		data.inputParameterChanges = pending ? &changes : nullptr;
		results.clearQueue ();
		if (processor->process (data) != kResultOk) throw Failure {"process"};
		pending = false;
		context.projectTimeSamples += frames;
		for (int32 i = 0; i < frames; i++)
		{
			float left = out.numChannels > 0 ? out.channelBuffers32[0][i] : 0;
			float right = out.numChannels > 1 ? out.channelBuffers32[1][i] : left;
			audio[i * 2] = left;
			audio[i * 2 + 1] = right;
		}
	}

	void stop ()
	{
		processor->setProcessing (false);
		plugin.component->setActive (false);
		data.unprepare ();
	}
};

static void process (const std::string& job, const std::string& source, const std::string& target, double rate)
{
	std::vector<Slot> slots = readJob (job);
	std::vector<std::unique_ptr<Plugin>> plugins;
	std::vector<std::unique_ptr<Runner>> runners;
	int64 latency = 0;
	for (auto& slot : slots)
	{
		plugins.push_back (std::make_unique<Plugin> ());
		plugins.back ()->load (slot);
		runners.push_back (std::make_unique<Runner> (*plugins.back ()));
		runners.back ()->start (rate, slot.params);
		latency += runners.back ()->processor->getLatencySamples ();
	}

	FILE* in = openFile (source, L"rb");
	FILE* out = openFile (target, L"wb");
	std::vector<float> audio (BLOCK * 2);
	// Lo que el plugin retrasa se descarta al principio y se completa con silencio al final: queda en su sitio.
	int64 skip = latency, owed = 0;
	for (;;)
	{
		size_t read = fread (audio.data (), sizeof (float) * 2, BLOCK, in);
		owed += static_cast<int64> (read);
		if (owed <= 0) break;
		std::fill (audio.begin () + read * 2, audio.end (), 0.0f);
		for (auto& runner : runners) runner->run (audio.data (), BLOCK);
		int64 from = std::min<int64> (skip, BLOCK);
		skip -= from;
		int64 count = std::min<int64> (BLOCK - from, owed);
		if (count > 0 && fwrite (audio.data () + from * 2, sizeof (float) * 2, static_cast<size_t> (count), out) != static_cast<size_t> (count))
			throw Failure {"io"};
		owed -= std::max<int64> (0, count);
	}
	fclose (in);
	fclose (out);
	for (auto& runner : runners) runner->stop ();
	answer ("{\"latency\":" + std::to_string (latency) + "}");
}

//--- Mirar -----------------------------------------------------------------------------------------

static void scan (const std::string& path)
{
	std::string error;
	auto module = VST3::Hosting::Module::create (path, error);
	if (!module) throw Failure {"load"};
	auto factory = module->getFactory ();
	std::string vendor = factory.info ().vendor ();
	std::string out;
	for (auto& info : factory.classInfos ())
	{
		if (info.category () != kVstAudioEffectClass) continue;
		out += std::string (out.empty () ? "" : ",") + "{\"id\":" + quoted (info.ID ().toString ()) + ",\"name\":" + quoted (info.name ()) +
		       ",\"vendor\":" + quoted (info.vendor ().empty () ? vendor : info.vendor ()) + ",\"category\":" + quoted (info.subCategoriesString ()) + "}";
	}
	answer ("[" + out + "]");
}

/** Los ajustes que la persona puede tocar (ni los ocultos, ni los de solo lectura, ni el de saltarse el plugin). */
static std::string paramsOf (Plugin& plugin)
{
	std::string out;
	if (!plugin.controller) return "[]";
	int32 count = plugin.controller->getParameterCount ();
	int shown = 0;
	for (int32 i = 0; i < count && shown < 200; i++)
	{
		ParameterInfo info {};
		if (plugin.controller->getParameterInfo (i, info) != kResultOk) continue;
		if (info.flags & (ParameterInfo::kIsHidden | ParameterInfo::kIsReadOnly | ParameterInfo::kIsBypass | ParameterInfo::kIsProgramChange)) continue;
		ParamValue value = plugin.controller->getParamNormalized (info.id);
		String128 text {};
		plugin.controller->getParamStringByValue (info.id, value, text);
		out += std::string (shown ? "," : "") + "{\"id\":" + std::to_string (info.id) + ",\"title\":" + quoted (VST3::StringConvert::convert (info.title)) +
		       ",\"units\":" + quoted (VST3::StringConvert::convert (info.units)) + ",\"steps\":" + std::to_string (info.stepCount) +
		       ",\"initial\":" + number (info.defaultNormalizedValue) + ",\"value\":" + number (value) +
		       ",\"text\":" + quoted (VST3::StringConvert::convert (text)) + "}";
		shown++;
	}
	return "[" + out + "]";
}

static void params (const std::string& job)
{
	Slot slot = readJob (job).front ();
	Plugin plugin;
	plugin.load (slot);
	answer (paramsOf (plugin));
}

//--- Su ventana ------------------------------------------------------------------------------------

struct Handler : IComponentHandler
{
	std::map<ParamID, ParamValue> changed;

	tresult PLUGIN_API beginEdit (ParamID) override { return kResultOk; }
	tresult PLUGIN_API performEdit (ParamID id, ParamValue value) override
	{
		changed[id] = value;
		return kResultOk;
	}
	tresult PLUGIN_API endEdit (ParamID) override { return kResultOk; }
	tresult PLUGIN_API restartComponent (int32) override { return kResultOk; }

	tresult PLUGIN_API queryInterface (const TUID iid, void** obj) override
	{
		QUERY_INTERFACE (iid, obj, FUnknown::iid, IComponentHandler)
		QUERY_INTERFACE (iid, obj, IComponentHandler::iid, IComponentHandler)
		*obj = nullptr;
		return kNoInterface;
	}
	// Vive lo que dura el programa: no se cuenta.
	uint32 PLUGIN_API addRef () override { return 1000; }
	uint32 PLUGIN_API release () override { return 1000; }
};

struct Frame : IPlugFrame
{
	HWND window = nullptr;

	void fit (const ViewRect& size)
	{
		RECT area {0, 0, size.right - size.left, size.bottom - size.top};
		AdjustWindowRectEx (&area, static_cast<DWORD> (GetWindowLongPtrW (window, GWL_STYLE)), FALSE, 0);
		SetWindowPos (window, nullptr, 0, 0, area.right - area.left, area.bottom - area.top, SWP_NOMOVE | SWP_NOZORDER | SWP_NOACTIVATE);
	}

	tresult PLUGIN_API resizeView (IPlugView* view, ViewRect* size) override
	{
		if (!size || !window) return kInvalidArgument;
		fit (*size);
		view->onSize (size);
		return kResultTrue;
	}

	tresult PLUGIN_API queryInterface (const TUID iid, void** obj) override
	{
		QUERY_INTERFACE (iid, obj, FUnknown::iid, IPlugFrame)
		QUERY_INTERFACE (iid, obj, IPlugFrame::iid, IPlugFrame)
		*obj = nullptr;
		return kNoInterface;
	}
	uint32 PLUGIN_API addRef () override { return 1000; }
	uint32 PLUGIN_API release () override { return 1000; }
};

static IPlugView* openView = nullptr;

static LRESULT CALLBACK windowProc (HWND window, UINT message, WPARAM wparam, LPARAM lparam)
{
	switch (message)
	{
		case WM_SIZE:
			if (openView && wparam != SIZE_MINIMIZED)
			{
				ViewRect size (0, 0, LOWORD (lparam), HIWORD (lparam));
				openView->onSize (&size);
			}
			return 0;
		case WM_TIMER:
		case WM_CLOSE:
			if (openView)
			{
				openView->setFrame (nullptr);
				openView->removed ();
				openView = nullptr;
			}
			DestroyWindow (window);
			return 0;
		case WM_DESTROY:
			PostQuitMessage (0);
			return 0;
	}
	return DefWindowProcW (window, message, wparam, lparam);
}

static void edit (const std::string& job, const std::string& target)
{
	Slot slot = readJob (job).front ();
	Plugin plugin;
	plugin.load (slot);

	static Handler handler;
	static Frame frame;
	IPtr<IPlugView> view;
	if (plugin.controller)
	{
		plugin.controller->setComponentHandler (&handler);
		view = owned (plugin.controller->createView (ViewType::kEditor));
	}
	if (!view || view->isPlatformTypeSupported (kPlatformTypeHWND) != kResultTrue)
	{
		answer ("{\"window\":false}");
		return;
	}

	SetProcessDpiAwarenessContext (DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
	WNDCLASSW type {};
	type.lpfnWndProc = windowProc;
	type.hInstance = GetModuleHandleW (nullptr);
	type.hCursor = LoadCursorW (nullptr, reinterpret_cast<LPCWSTR> (IDC_ARROW));
	type.lpszClassName = L"PrimeCutVst";
	RegisterClassW (&type);

	DWORD style = WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX;
	if (view->canResize () == kResultTrue) style |= WS_THICKFRAME | WS_MAXIMIZEBOX;
	frame.window = CreateWindowExW (0, type.lpszClassName, wide (plugin.name).c_str (), style, CW_USEDEFAULT, CW_USEDEFAULT, 640, 480,
	                                nullptr, nullptr, type.hInstance, nullptr);
	if (!frame.window) throw Failure {"window"};

	FUnknownPtr<IPlugViewContentScaleSupport> scale (view);
	if (scale) scale->setContentScaleFactor (GetDpiForWindow (frame.window) / 96.0f);
	view->setFrame (&frame);
	ViewRect size {};
	if (view->getSize (&size) == kResultTrue) frame.fit (size);
	if (view->attached (frame.window, kPlatformTypeHWND) != kResultTrue) throw Failure {"window"};
	openView = view;
	ShowWindow (frame.window, SW_SHOWNORMAL);
	SetWindowPos (frame.window, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
	SetWindowPos (frame.window, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
	SetForegroundWindow (frame.window);
	// Para las pruebas: la ventana se cierra sola.
	if (const char* close = getenv ("PRIMECUT_VST_CERRAR")) SetTimer (frame.window, 1, static_cast<UINT> (atoi (close)), nullptr);

	MSG message;
	while (GetMessageW (&message, nullptr, 0, 0) > 0)
	{
		TranslateMessage (&message);
		DispatchMessageW (&message);
	}

	// Lo que se movió en la ventana tiene que llegar al procesador antes de guardar su estado.
	if (!handler.changed.empty ())
	{
		Runner runner (plugin);
		runner.start (48000, handler.changed);
		std::vector<float> silence (BLOCK * 2, 0.0f);
		runner.run (silence.data (), BLOCK);
		runner.stop ();
		for (auto& param : handler.changed) plugin.controller->setParamNormalized (param.first, param.second);
	}
	plugin.save (target);
	std::string changed;
	for (auto& param : handler.changed)
		changed += std::string (changed.empty () ? "" : ",") + "\"" + std::to_string (param.first) + "\":" + number (param.second);
	answer ("{\"window\":true,\"changed\":{" + changed + "}}");
}

//--------------------------------------------------------------------------------------------------

int wmain (int argc, wchar_t** argv)
{
	SetErrorMode (SEM_FAILCRITICALERRORS | SEM_NOGPFAULTERRORBOX | SEM_NOOPENFILEERRORBOX);
	OleInitialize (nullptr);
	static HostApplication host;
	PluginContextFactory::instance ().setPluginContext (&host);

	std::vector<std::string> args;
	for (int i = 1; i < argc; i++) args.push_back (utf8 (argv[i]));
	int code = 0;
	try
	{
		if (args.size () == 2 && args[0] == "scan") scan (args[1]);
		else if (args.size () == 2 && args[0] == "params") params (args[1]);
		else if (args.size () == 5 && args[0] == "process") process (args[1], args[2], args[3], atof (args[4].c_str ()));
		else if (args.size () == 3 && args[0] == "edit") edit (args[1], args[2]);
		else throw Failure {"usage"};
	}
	catch (const Failure& failure)
	{
		printf ("\n@@ERR %s\n", failure.code.c_str ());
		code = 1;
	}
	catch (...)
	{
		printf ("\n@@ERR crash\n");
		code = 1;
	}
	fflush (stdout);
	// Muchos plugins fallan al descargarse: el trabajo ya está hecho, se sale sin pasar por ahí.
	TerminateProcess (GetCurrentProcess (), static_cast<UINT> (code));
	return code;
}
