import React from 'react';
import { colors, initialBody } from '../config/fit';

/** Restricts a numeric value to a configured minimum and maximum. */
const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));

/** Builds the schematic avatar and applies garment fit colors to its measurement zones. */
/** Legacy SVG body visualization retained from MVP 0.1; not the current anatomical renderer. */
export function Avatar({ body, category, zones = [] }) {
  const value = (key) => Number(body[key]) || initialBody[key];
  const shoulder = clamp(value('shoulder') * 1.3, 39, 80);
  const chest = clamp(value('chest') * 0.48, 34, 84);
  const waist = clamp(value('waist') * 0.43, 27, 83);
  const hips = clamp(value('hips') * 0.46, 34, 85);
  const thigh = clamp(value('thigh') * 0.26, 12, 31);
  const height = clamp(value('height') / 175, 0.8, 1.15);
  const leg = clamp(value('inseam') * 1.32, 75, 140);
  const foot = 198 + leg;
  const zone = (name) => colors[zones.find((zoneItem) => zoneItem.zone === name)?.status || 'unknown'];

  const torso = `M138 65 Q150 78 162 65 L${150 + shoulder} 80 Q${150 + chest} 110 ${150 + waist} 166 L${150 + hips} 199 L${150 - hips} 199 L${150 - waist} 166 Q${150 - chest} 110 ${150 - shoulder} 80 Z`;
  const tee = `M138 65 Q150 83 162 65 L${150 + shoulder} 78 L${174 + shoulder} 115 L${152 + shoulder} 128 L${150 + chest} 110 L${150 + waist + 6} 178 Q150 185 ${150 - waist - 6} 178 L${150 - chest} 110 L${148 - shoulder} 128 L${126 - shoulder} 115 L${150 - shoulder} 78 Z`;
  const pants = `M${150 - waist} 159 Q150 164 ${150 + waist} 159 L${150 + hips} 196 L${150 + thigh * 2 + 9} ${foot} L${150 + 9} ${foot} L150 215 L141 ${foot} L${150 - thigh * 2 - 9} ${foot} L${150 - hips} 196 Z`;

  return (
    <svg className="avatar" viewBox="0 -42 300 422" role="img" aria-label="Schematic avatar with garment fit zones" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="tee"><path d={tee} /></clipPath>
        <clipPath id="pants"><path d={pants} /></clipPath>
      </defs>
      <ellipse cx="150" cy="359" rx="88" ry="8" fill="#dce4df" />
      <g transform={`translate(150 355) scale(1 ${height}) translate(-150 -355)`} stroke="#687b72" strokeWidth="1.3" strokeLinejoin="round">
        <g fill="#d9c6b5">
          <ellipse cx="150" cy="40" rx="21" ry="25" />
          <path d="M139 60 L138 73 L162 73 L161 60Z" />
          <path d={torso} />
          <path d={`M${150 - shoulder} 80 L${125 - shoulder} 158 L${124 - shoulder} 194 Q${131 - shoulder} 207 ${138 - shoulder} 193 L${141 - shoulder} 158 L${165 - shoulder} 103Z`} />
          <path d={`M${150 + shoulder} 80 L${175 + shoulder} 158 L${176 + shoulder} 194 Q${169 + shoulder} 207 ${162 + shoulder} 193 L${159 + shoulder} 158 L${135 + shoulder} 103Z`} />
        </g>
        <path d={pants} fill="#556963" />
        <path d={`M141 ${foot} l-2 12 h-${thigh * 2 + 13} q-8 -5 5 -12 Z M159 ${foot} l2 12 h${thigh * 2 + 13} q8 -5 -5 -12Z`} fill="#394a45" />
        {category === 'tee'
          ? <>
              <path d={tee} fill="#b1bdb7" />
              <g clipPath="url(#tee)" stroke="none">
                <rect width="300" y="60" height="42" fill={zone('shoulder')} />
                <rect width="300" y="102" height="43" fill={zone('chest')} />
                <rect width="300" y="145" height="42" fill={zone('waist')} />
              </g>
              <path d={tee} fill="none" />
            </>
          : <>
              <path d={tee} fill="#dce4df" />
              <g clipPath="url(#pants)" stroke="none">
                <rect width="300" y="159" height="20" fill={zone('waist')} />
                <rect width="300" y="179" height="35" fill={zone('hips')} />
                <rect width="300" y="214" height={Math.max(20, leg * 0.48)} fill={zone('thigh')} />
                <rect width="300" y={214 + Math.max(20, leg * 0.48)} height="130" fill={zone('inseam')} />
              </g>
              <path d={pants} fill="none" />
            </>}
      </g>
    </svg>
  );
}
