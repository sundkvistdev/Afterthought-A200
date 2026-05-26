import React from 'react';

interface PhoneSimulatorProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  powerOn: boolean;
  sendDeviceKey: (key: string) => void;
  activeFrameName: string;
  onDeviceKeyDown: (key: string) => void;
  onDeviceKeyUp: (key: string) => void;
}

export const PhoneSimulator: React.FC<PhoneSimulatorProps> = ({
  canvasRef,
  powerOn,
  activeFrameName,
  onDeviceKeyDown,
  onDeviceKeyUp
}) => {
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, key: string) => {
    e.preventDefault();
    onDeviceKeyDown(key);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>, key: string) => {
    e.preventDefault();
    onDeviceKeyUp(key);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>, key: string) => {
    e.preventDefault();
    onDeviceKeyUp(key);
  };

  return (
    <div className="w-[280px] h-full shrink-0 border-l border-[#a2a6b9] bg-[#e6e8f4] flex flex-col justify-start items-center overflow-y-auto p-3.5 no-scrollbar select-none">
      
      {/* Compilation diagnostics mini alert badge */}
      <div className="flex items-center gap-1 p-1 px-2.5 bg-stone-900/90 border border-stone-800 rounded-lg text-[9px] font-mono mb-4 shrink-0 w-full max-w-[230px] shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-stone-500 animate-pulse shrink-0" />
        <span className="text-stone-400 truncate flex-1 leading-none uppercase">ROM Target:</span>
        <span className="text-amber-500 font-bold uppercase truncate max-w-[80px] leading-none">{activeFrameName}</span>
      </div>

      {/* Hardware Render device wrapper */}
      <div className="relative">
        {/* Classic 3D dual-tone silver/gray molded plastic retro chassis - tightly shaped */}
        <div className="w-[240px] min-h-[525px] bg-gradient-to-b from-[#bdc2ca] via-[#949aa2] to-[#60656a] border-[5px] border-stone-600 rounded-[32px] p-2.5 flex flex-col items-center justify-start shadow-[inset_0_3px_5px_rgba(255,255,255,0.7),0_12px_24px_rgba(0,0,0,0.6)] overflow-hidden">
          
          {/* Phone Speaker Cutout */}
          <div className="w-10 h-1.5 bg-gradient-to-b from-stone-900 to-stone-950 rounded-full border-t border-stone-700 shadow-inner mb-3 mt-1 shrink-0 flex items-center justify-center gap-1">
            <span className="w-0.5 h-0.5 bg-stone-700 rounded-full" />
            <span className="w-0.5 h-0.5 bg-stone-700 rounded-full" />
          </div>

          {/* Dark glass screen protective bezel frame (taller than wide screen, solid portrait layout) */}
          <div className="w-[184px] h-[224px] bg-[#1b1c22] border-3 border-stone-700/90 p-2 rounded-xl shadow-[inset_0_3px_6px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center relative shrink-0">
            <div className="relative border border-stone-900 p-0 bg-black rounded shadow-[inset_0_4px_12px_rgba(0,0,0,0.95)] flex items-center justify-center overflow-hidden w-[164px] h-[204px]">
              <canvas
                ref={canvasRef}
                width={128}
                height={160}
                style={{ imageRendering: 'pixelated' }}
                className={`w-[160px] h-[200px] bg-black block transition-all ${powerOn ? 'opacity-100' : 'opacity-0'}`}
              />
              {!powerOn && (
                <div className="absolute inset-0 bg-[#000000] flex flex-col items-center justify-center text-[9px] font-mono text-stone-600 select-none uppercase tracking-widest font-bold text-center p-2 gap-1.5">
                  <span>Power Off</span>
                  <span className="text-[7.5px] font-normal text-stone-700 normal-case tracking-wide">Hold END down to toggle boot</span>
                </div>
              )}
            </div>
          </div>

          {/* Retro Brand Label */}
          <div className="mt-2 text-[8px] font-sans font-black tracking-[0.2em] text-[#1c1d22] uppercase select-none shrink-0 drop-shadow-[0_1px_0_rgba(255,255,255,0.2)]">
            SAMSOFT A200
          </div>

          {/* Tactile Retro plastic keypad fully integrated inside the phone chassis */}
          <div className="w-full mt-2.5 p-2 bg-stone-850/95 rounded-2xl border border-stone-800 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.6)] flex flex-col gap-1.5 shrink-0">
            
            {/* Main Action & Keypad area nested as a single continuous grid */}
            <div className="grid grid-cols-3 gap-1.5">
              
              {/* Row 1: SFT_L, UP arrow, SFT_R */}
              <button 
                onPointerDown={(e) => handlePointerDown(e, 'SOFT_L')}
                onPointerUp={(e) => handlePointerUp(e, 'SOFT_L')}
                onPointerLeave={(e) => handlePointerLeave(e, 'SOFT_L')}
                className="h-8 bg-gradient-to-b from-stone-100 to-stone-300 hover:from-white hover:to-stone-200 text-stone-800 font-extrabold tracking-tight rounded-md border-b-[2px] border-b-stone-500 shadow-sm active:translate-y-0.5 active:border-b-0 transition-all font-mono text-[9px] cursor-pointer"
              >
                SFT_L
              </button>
              
              <button 
                onPointerDown={(e) => handlePointerDown(e, 'UP')}
                onPointerUp={(e) => handlePointerUp(e, 'UP')}
                onPointerLeave={(e) => handlePointerLeave(e, 'UP')}
                className="h-8 bg-gradient-to-b from-stone-600 to-stone-850 hover:from-stone-500 text-white font-black rounded-md border-b-[2px] border-b-stone-900 shadow-sm active:translate-y-0.5 active:border-b-0 transition-all flex items-center justify-center text-xs cursor-pointer"
                title="UP Directional"
              >
                ▲
              </button>
              
              <button 
                onPointerDown={(e) => handlePointerDown(e, 'SOFT_R')}
                onPointerUp={(e) => handlePointerUp(e, 'SOFT_R')}
                onPointerLeave={(e) => handlePointerLeave(e, 'SOFT_R')}
                className="h-8 bg-gradient-to-b from-stone-100 to-stone-300 hover:from-white hover:to-stone-200 text-stone-800 font-extrabold tracking-tight rounded-md border-b-[2px] border-b-stone-500 shadow-sm active:translate-y-0.5 active:border-b-0 transition-all font-mono text-[9px] cursor-pointer"
              >
                SFT_R
              </button>

              {/* Row 2: CALL, DOWN arrow, END */}
              <button 
                onPointerDown={(e) => handlePointerDown(e, 'CALL')}
                onPointerUp={(e) => handlePointerUp(e, 'CALL')}
                onPointerLeave={(e) => handlePointerLeave(e, 'CALL')}
                className="h-8 bg-gradient-to-b from-emerald-100 to-emerald-300 hover:from-emerald-50 hover:to-emerald-200 text-emerald-950 font-black rounded-md border-b-[2px] border-b-emerald-600 shadow-sm active:translate-y-0.5 active:border-b-0 transition-all text-[8px] cursor-pointer uppercase flex items-center justify-center gap-0.5"
              >
                <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                CALL
              </button>
              
              <button 
                onPointerDown={(e) => handlePointerDown(e, 'DOWN')}
                onPointerUp={(e) => handlePointerUp(e, 'DOWN')}
                onPointerLeave={(e) => handlePointerLeave(e, 'DOWN')}
                className="h-8 bg-gradient-to-b from-stone-600 to-stone-850 hover:from-stone-500 text-white font-black rounded-md border-b-[2px] border-b-stone-900 shadow-sm active:translate-y-0.5 active:border-b-0 transition-all flex items-center justify-center text-xs cursor-pointer"
                title="DOWN Directional"
              >
                ▼
              </button>
              
              <button 
                onPointerDown={(e) => handlePointerDown(e, 'END')}
                onPointerUp={(e) => handlePointerUp(e, 'END')}
                onPointerLeave={(e) => handlePointerLeave(e, 'END')}
                className="h-8 bg-gradient-to-b from-rose-100 to-rose-300 hover:from-rose-50 hover:to-rose-200 text-rose-950 font-black rounded-md border-b-[2px] border-b-rose-600 shadow-sm active:translate-y-0.5 active:border-b-0 transition-all text-[8px] cursor-pointer uppercase flex items-center justify-center gap-0.5"
                title="Press and hold to power boot device"
              >
                <span className="w-1 h-1 rounded-full bg-rose-500 animate-pulse" />
                END
              </button>

              {/* Rows 3-6: Numeric Keys 1-9, *, 0, # */}
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(key => (
                <button
                  key={key}
                  onPointerDown={(e) => handlePointerDown(e, key)}
                  onPointerUp={(e) => handlePointerUp(e, key)}
                  onPointerLeave={(e) => handlePointerLeave(e, key)}
                  className="h-8.5 bg-gradient-to-b from-stone-100 to-stone-250 hover:from-white hover:to-stone-150 text-stone-900 rounded-md border-b-[2px] border-b-stone-400 active:translate-y-0.5 active:border-b-0 active:bg-stone-300 flex flex-col justify-center items-center shadow-xs transition-all duration-75 relative cursor-pointer"
                >
                  <span className="text-stone-950 text-xs font-bold leading-none select-none">{key}</span>
                  <span className="text-[5.5px] font-sans text-stone-500 font-bold uppercase mt-0.5 scale-[0.8] select-none leading-none">
                    {key === '2' ? 'abc' : key === '3' ? 'def' : key === '4' ? 'ghi' : key === '5' ? 'jkl' : key === '6' ? 'mno' : key === '7' ? 'pqrs' : key === '8' ? 'tuv' : key === '9' ? 'wxyz' : key === '0' ? 'space' : ' '}
                  </span>
                </button>
              ))}

            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
