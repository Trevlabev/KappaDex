// Research-only process audio proof. Adapted activation and fixed PCM approach
// from Microsoft ApplicationLoopback (MIT); see LICENSE-MICROSOFT.txt.
// No capture unless explicitly invoked with a process ID and bounded duration.
// No endpoint loopback, playback, files, device enumeration, or network access.
#include <windows.h>
#include <mmdeviceapi.h>
#include <audioclient.h>
#include <audioclientactivationparams.h>
#include <propidl.h>
#include <wrl.h>
#include <cwchar>
#include <cstdio>
#include <cstdint>
#include <vector>
#include <algorithm>
#include <cstring>
using Microsoft::WRL::ComPtr;
using Microsoft::WRL::RuntimeClass;
using Microsoft::WRL::RuntimeClassFlags;
using Microsoft::WRL::ClassicCom;
using Microsoft::WRL::FtmBase;
using Microsoft::WRL::Make;
struct Handle {
    HANDLE h = nullptr;
    explicit Handle(HANDLE value = nullptr):h(value){}
    ~Handle(){if(h && h!=INVALID_HANDLE_VALUE) CloseHandle(h);}
    Handle(const Handle&)=delete; Handle& operator=(const Handle&)=delete;
    explicit operator bool() const{return h && h!=INVALID_HANDLE_VALUE;}
};
static bool number(const wchar_t* s, DWORD lo, DWORD hi, DWORD& out) {
    if(!s || !*s) return false;
    uint64_t n=0;
    for(;*s;++s){if(*s<L'0'||*s>L'9')return false;n=n*10+(*s-L'0');if(n>hi)return false;}
    if(n<lo)return false;out=static_cast<DWORD>(n);return true;
}
class Activation final : public RuntimeClass<RuntimeClassFlags<ClassicCom>, IActivateAudioInterfaceCompletionHandler, FtmBase> {
public:
    Handle ready{CreateEventW(nullptr,TRUE,FALSE,nullptr)};
    HRESULT result=E_FAIL;
    ComPtr<IAudioClient> client;
    STDMETHOD(ActivateCompleted)(IActivateAudioInterfaceAsyncOperation* operation) override {
        HRESULT status=E_FAIL;ComPtr<IUnknown> unknown;
        result=operation->GetActivateResult(&status,unknown.GetAddressOf());
        if(SUCCEEDED(result))result=status;
        if(SUCCEEDED(result))result=unknown.As(&client);
        SetEvent(ready.h);return S_OK;
    }
};
static int fail(const char* stage,HRESULT hr){std::fprintf(stderr,"%s: 0x%08lX\n",stage,static_cast<unsigned long>(hr));return 1;}
static bool writeAll(HANDLE output,const BYTE* data,DWORD size){while(size){DWORD done=0;if(!WriteFile(output,data,size,&done,nullptr)||!done)return false;data+=done;size-=done;}return true;}
static int capture(DWORD pid,DWORD duration) {
    if(pid==GetCurrentProcessId())return fail("self capture refused",E_INVALIDARG);
    HANDLE output=GetStdHandle(STD_OUTPUT_HANDLE);
    if(!output||output==INVALID_HANDLE_VALUE||GetFileType(output)!=FILE_TYPE_PIPE)return fail("stdout must be a pipe",E_INVALIDARG);
    Handle process{OpenProcess(SYNCHRONIZE|PROCESS_QUERY_LIMITED_INFORMATION,FALSE,pid)};
    if(!process||WaitForSingleObject(process.h,0)!=WAIT_TIMEOUT)return fail("target unavailable",E_INVALIDARG);
    auto activation=Make<Activation>();if(!activation||!activation->ready)return fail("activation event",E_OUTOFMEMORY);
    AUDIOCLIENT_ACTIVATION_PARAMS params{};params.ActivationType=AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK;
    params.ProcessLoopbackParams.TargetProcessId=pid;
    params.ProcessLoopbackParams.ProcessLoopbackMode=PROCESS_LOOPBACK_MODE_INCLUDE_TARGET_PROCESS_TREE;
    PROPVARIANT var{};var.vt=VT_BLOB;var.blob.cbSize=sizeof(params);var.blob.pBlobData=reinterpret_cast<BYTE*>(&params);
    ComPtr<IActivateAudioInterfaceAsyncOperation> op;
    HRESULT hr=ActivateAudioInterfaceAsync(VIRTUAL_AUDIO_DEVICE_PROCESS_LOOPBACK,__uuidof(IAudioClient),&var,activation.Get(),op.GetAddressOf());
    if(FAILED(hr))return fail("activate (requires supported Windows build)",hr);
    HANDLE init[]{activation->ready.h,process.h};if(WaitForMultipleObjects(2,init,FALSE,5000)!=WAIT_OBJECT_0)return fail("activation timed out or target exited",E_ABORT);
    if(FAILED(activation->result))return fail("activation result",activation->result);
    auto client=activation->client;
    WAVEFORMATEX format{};format.wFormatTag=WAVE_FORMAT_PCM;format.nChannels=2;format.nSamplesPerSec=48000;format.wBitsPerSample=16;format.nBlockAlign=4;format.nAvgBytesPerSec=192000;
    hr=client->Initialize(AUDCLNT_SHAREMODE_SHARED,AUDCLNT_STREAMFLAGS_LOOPBACK|AUDCLNT_STREAMFLAGS_EVENTCALLBACK|AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM,0,0,&format,nullptr);
    if(FAILED(hr))return fail("initialize 48 kHz stereo PCM",hr);
    Handle event{CreateEventW(nullptr,FALSE,FALSE,nullptr)};if(!event)return fail("capture event",HRESULT_FROM_WIN32(GetLastError()));
    hr=client->SetEventHandle(event.h);if(FAILED(hr))return fail("set event",hr);
    ComPtr<IAudioCaptureClient> input;hr=client->GetService(IID_PPV_ARGS(input.GetAddressOf()));if(FAILED(hr))return fail("capture client",hr);
    hr=client->Start();if(FAILED(hr))return fail("start",hr);
    const ULONGLONG until=GetTickCount64()+duration;HANDLE events[]{event.h,process.h};int result=0;uint64_t written=0;
    while(GetTickCount64()<until){
        const auto now=GetTickCount64();if(now>=until)break;
        const DWORD wait=WaitForMultipleObjects(2,events,FALSE,static_cast<DWORD>(std::min<ULONGLONG>(100,until-now)));
        if(wait==WAIT_OBJECT_0+1){result=fail("target exited",E_ABORT);break;}
        if(wait==WAIT_TIMEOUT)continue;
        if(wait!=WAIT_OBJECT_0){result=fail("capture wait",E_FAIL);break;}
        for(;;){UINT32 count=0;hr=input->GetNextPacketSize(&count);if(FAILED(hr)||!count)break;
            BYTE* bytes=nullptr;UINT32 frames=0;DWORD flags=0;hr=input->GetBuffer(&bytes,&frames,&flags,nullptr,nullptr);if(FAILED(hr))break;
            // Do not hold the WASAPI packet while writing to a pipe. Never dereference silent data.
            if(frames>48000||(!bytes&&!(flags&AUDCLNT_BUFFERFLAGS_SILENT))){input->ReleaseBuffer(frames);hr=E_UNEXPECTED;break;}
            std::vector<BYTE> copy(static_cast<size_t>(frames)*4,0);if(!(flags&AUDCLNT_BUFFERFLAGS_SILENT)&&frames)std::memcpy(copy.data(),bytes,copy.size());
            hr=input->ReleaseBuffer(frames);if(FAILED(hr))break;
            if(!writeAll(output,copy.data(),static_cast<DWORD>(copy.size()))){hr=E_ABORT;break;}written+=frames;
            if(GetTickCount64()>=until)break;
        }
        if(FAILED(hr)){result=fail("capture packet or pipe",hr);break;}
    }
    client->Stop();std::fprintf(stderr,"captured_frames=%llu\n",static_cast<unsigned long long>(written));
    return result;
}
int wmain(int argc,wchar_t** argv){
    DWORD pid=0,duration=0;
    if(argc==2&&!wcscmp(argv[1],L"--self-test")){DWORD n=0;return number(L"123",1,UINT32_MAX,n)&&n==123&&!number(L"-1",1,UINT32_MAX,n)&&!number(L"4294967296",1,UINT32_MAX,n)&&!number(L"30001",1,30000,n)?0:1;}
    if(argc!=5||wcscmp(argv[1],L"--pid")||wcscmp(argv[3],L"--duration-ms")||!number(argv[2],1,UINT32_MAX,pid)||!number(argv[4],250,30000,duration)){std::fprintf(stderr,"Usage: kd-process-audio --pid PID --duration-ms 250..30000 (binary stdout pipe)\n");return 2;}
    HRESULT hr=CoInitializeEx(nullptr,COINIT_MULTITHREADED);if(FAILED(hr))return fail("COM",hr);
    int rc=capture(pid,duration);CoUninitialize();return rc;
}
