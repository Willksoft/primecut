// Plugin VST3 de prueba para las autopruebas: volumen, invertir la fase, 100 muestras de retardo y una
// ventana mínima que, al abrirse, pone el volumen en 0.25 (como si la persona moviera la perilla).
// No viaja con la aplicación.

#include <windows.h>

#include <cstring>
#include <vector>

#include "pluginterfaces/base/ibstream.h"
#include "pluginterfaces/vst/ivstparameterchanges.h"
#include "public.sdk/source/common/pluginview.h"
#include "public.sdk/source/main/pluginfactory.h"
#include "public.sdk/source/vst/vstsinglecomponenteffect.h"

using namespace Steinberg;
using namespace Steinberg::Vst;

static const ParamID kGain = 0;
static const ParamID kFlip = 1;
static const int kDelay = 100;

class View : public CPluginView
{
public:
	View (EditController* owner) : owner (owner) { rect = ViewRect (0, 0, 320, 120); }

	tresult PLUGIN_API isPlatformTypeSupported (FIDString type) override
	{
		return strcmp (type, kPlatformTypeHWND) == 0 ? kResultTrue : kResultFalse;
	}

	tresult PLUGIN_API attached (void* parent, FIDString type) override
	{
		CreateWindowExW (0, L"STATIC", L"Plugin de prueba: volumen al 25 %", WS_CHILD | WS_VISIBLE, 16, 16, 280, 24,
		                 static_cast<HWND> (parent), nullptr, nullptr, nullptr);
		owner->beginEdit (kGain);
		owner->setParamNormalized (kGain, 0.25);
		owner->performEdit (kGain, 0.25);
		owner->endEdit (kGain);
		return CPluginView::attached (parent, type);
	}

private:
	EditController* owner;
};

class Gain : public SingleComponentEffect
{
public:
	static FUnknown* create (void*) { return static_cast<IAudioProcessor*> (new Gain); }

	tresult PLUGIN_API initialize (FUnknown* context) override
	{
		tresult result = SingleComponentEffect::initialize (context);
		if (result != kResultOk) return result;
		addAudioInput (STR16 ("Entrada"), SpeakerArr::kStereo);
		addAudioOutput (STR16 ("Salida"), SpeakerArr::kStereo);
		parameters.addParameter (STR16 ("Volumen"), STR16 ("x"), 0, 1.0, ParameterInfo::kCanAutomate, kGain);
		parameters.addParameter (STR16 ("Invertir fase"), nullptr, 1, 0.0, ParameterInfo::kCanAutomate, kFlip);
		return kResultOk;
	}

	tresult PLUGIN_API setActive (TBool state) override
	{
		left.assign (kDelay, 0.0f);
		right.assign (kDelay, 0.0f);
		at = 0;
		return SingleComponentEffect::setActive (state);
	}

	uint32 PLUGIN_API getLatencySamples () override { return kDelay; }

	tresult PLUGIN_API process (ProcessData& data) override
	{
		if (data.inputParameterChanges)
			for (int32 i = 0; i < data.inputParameterChanges->getParameterCount (); i++)
			{
				IParamValueQueue* queue = data.inputParameterChanges->getParameterData (i);
				int32 offset = 0;
				ParamValue value = 0;
				if (!queue || queue->getPoint (queue->getPointCount () - 1, offset, value) != kResultTrue) continue;
				if (queue->getParameterId () == kGain) gain = value;
				if (queue->getParameterId () == kFlip) flip = value > 0.5;
			}
		if (data.numInputs < 1 || data.numOutputs < 1) return kResultOk;
		float scale = static_cast<float> (flip ? -gain : gain);
		for (int32 i = 0; i < data.numSamples; i++)
		{
			float l = data.inputs[0].channelBuffers32[0][i], r = data.inputs[0].channelBuffers32[1][i];
			data.outputs[0].channelBuffers32[0][i] = left[at] * scale;
			data.outputs[0].channelBuffers32[1][i] = right[at] * scale;
			left[at] = l;
			right[at] = r;
			at = (at + 1) % kDelay;
		}
		return kResultOk;
	}

	tresult PLUGIN_API setState (IBStream* state) override
	{
		double saved[2] = {1, 0};
		int32 read = 0;
		if (!state || state->read (saved, sizeof saved, &read) != kResultOk || read != sizeof saved) return kResultFalse;
		gain = saved[0];
		flip = saved[1] > 0.5;
		setParamNormalized (kGain, gain);
		setParamNormalized (kFlip, flip ? 1 : 0);
		return kResultOk;
	}

	tresult PLUGIN_API getState (IBStream* state) override
	{
		double saved[2] = {gain, flip ? 1.0 : 0.0};
		return state ? state->write (saved, sizeof saved, nullptr) : kResultFalse;
	}

	IPlugView* PLUGIN_API createView (FIDString name) override
	{
		return strcmp (name, ViewType::kEditor) == 0 ? new View (this) : nullptr;
	}

private:
	double gain = 1;
	bool flip = false;
	std::vector<float> left = std::vector<float> (kDelay), right = std::vector<float> (kDelay);
	int at = 0;
};

static const FUID kId (0x5072696D, 0x65437574, 0x50727565, 0x62610001);

BEGIN_FACTORY_DEF ("Prime Cut Pro", "https://primecutpro.vercel.app", "")
DEF_CLASS2 (INLINE_UID_FROM_FUID (kId), PClassInfo::kManyInstances, kVstAudioEffectClass, "Prueba de Prime Cut", 0,
            "Fx|Tools", "1.0.0", kVstVersionString, Gain::create)
END_FACTORY
