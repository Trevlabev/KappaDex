// Synthetic Windows render source for process-loopback isolation qualification only.
// This executable is not shipped with Studio.
#include <windows.h>
#include <mmsystem.h>
#include <cmath>
#include <cstdio>
#include <cwchar>
#include <vector>
int wmain(int argc,wchar_t** argv){
    if(argc!=2)return 2;
    const double frequency=!wcscmp(argv[1],L"440")?440.0:!wcscmp(argv[1],L"997")?997.0:0.0;
    if(!frequency)return 2;
    constexpr unsigned rate=48000,seconds=20;
    std::vector<short> samples(rate*seconds*2);
    for(unsigned i=0;i<rate*seconds;++i){auto v=static_cast<short>(3200*std::sin(6.283185307179586*frequency*i/rate));samples[i*2]=samples[i*2+1]=v;}
    WAVEFORMATEX f{};f.wFormatTag=WAVE_FORMAT_PCM;f.nChannels=2;f.nSamplesPerSec=rate;f.wBitsPerSample=16;f.nBlockAlign=4;f.nAvgBytesPerSec=rate*4;
    HWAVEOUT out=nullptr;MMRESULT rc=waveOutOpen(&out,WAVE_MAPPER,&f,0,0,CALLBACK_NULL);if(rc!=MMSYSERR_NOERROR){std::fprintf(stderr,"waveOutOpen failed: %u\n",rc);return 1;}
    WAVEHDR h{};h.lpData=reinterpret_cast<LPSTR>(samples.data());h.dwBufferLength=static_cast<DWORD>(samples.size()*sizeof(short));
    rc=waveOutPrepareHeader(out,&h,sizeof(h));if(rc==MMSYSERR_NOERROR){rc=waveOutWrite(out,&h,sizeof(h));if(rc==MMSYSERR_NOERROR){std::puts("READY");std::fflush(stdout);const auto end=GetTickCount64()+seconds*1000+2000;while(!(h.dwFlags&WHDR_DONE)&&GetTickCount64()<end)Sleep(25);if(!(h.dwFlags&WHDR_DONE))rc=MMSYSERR_ERROR;}waveOutReset(out);waveOutUnprepareHeader(out,&h,sizeof(h));}waveOutClose(out);return rc==MMSYSERR_NOERROR?0:1;
}
