import { ReactNode } from 'react';
import s from './DeviceFrame.module.css';

export const FRAME = {
  iphone: { screenW: 390, screenH: 844, bezel: 14 },
  ipad: { screenW: 820, screenH: 1180, bezel: 22 },
  macbook: { screenW: 1440, screenH: 900 },
};

export function frameSize(device: 'iphone' | 'ipad' | 'macbook', landscape: boolean) {
  if (device === 'macbook') return { w: 1640, h: 1010 };
  const f = FRAME[device];
  const w = f.screenW + f.bezel * 2;
  const h = f.screenH + f.bezel * 2;
  return landscape ? { w: h, h: w } : { w, h };
}

export function PhoneFrame({ landscape, children }: { landscape: boolean; children: ReactNode }) {
  const { w, h } = frameSize('iphone', landscape);
  return (
    <div className={`${s.phone} ${landscape ? s.landscape : ''}`} style={{ width: w, height: h }}>
      <div className={s.btnL1} />
      <div className={s.btnL2} />
      <div className={s.btnL3} />
      <div className={s.btnR} />
      <div className={s.phoneScreen}>{children}</div>
      <div className={s.island} aria-hidden />
    </div>
  );
}

export function TabletFrame({ landscape, children }: { landscape: boolean; children: ReactNode }) {
  const { w, h } = frameSize('ipad', landscape);
  return (
    <div className={`${s.tablet} ${landscape ? s.landscape : ''}`} style={{ width: w, height: h }}>
      <div className={s.tabletScreen}>{children}</div>
      <div className={s.camera} aria-hidden />
    </div>
  );
}

export function LaptopFrame({ children }: { children: ReactNode }) {
  return (
    <div className={s.laptop}>
      <div className={s.lid}>
        <div className={s.laptopScreen}>{children}</div>
        <div className={s.notch} aria-hidden />
      </div>
      <div className={s.hinge} aria-hidden />
      <div className={s.base} aria-hidden>
        <div className={s.groove} />
      </div>
    </div>
  );
}
