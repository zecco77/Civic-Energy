import { IsoFigure } from '../figures/IsoFigure';
import React from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

const TEAM = [
  {
    name: 'Zalak (Zecco) Patel',
    role: 'CO-FOUNDER AND CEO',
    image: './Zalak_Patel.jpg',
  },
  {
    name: 'Arushi Malhotra',
    role: 'COO',
    image: './Arushi.jpg',
  },
  {
    name: 'Sameed Iqbal',
    role: 'CTO',
    image: './Sameed.jpg', 
  }
];

export function TeamPage() {
  return (
    <div className="bg-bg flex flex-col font-sans">
      <main className="flex-1 pt-28 pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12 pb-10 border-b border-dashed border-primary/20 grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-10 items-center">
            <div>
            <p className="font-geist-mono text-[11px] uppercase tracking-[0.2em] text-primary/50">Team</p>
            <h1 className="font-geist text-[40px] sm:text-[56px] leading-[1.02] tracking-[-0.03em] mt-5 max-w-3xl">Three Chicagoans building the follow-through</h1>
            <p className="text-lg text-primary/60 mt-6 max-w-2xl">Civic Energy is founder-funded and based in Chicago. We started it because the city's buildings already measure their energy and nobody helps them fix it.</p>
            </div>
            <div className="min-w-0"><IsoFigure name="team" /></div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {TEAM.map((member) => (
              <div key={member.name} className="flex flex-col items-center">
                <div className="relative w-full aspect-[4/5] sm:aspect-square md:aspect-[4/5] object-cover mb-4 rounded-xl overflow-hidden bg-primary/10">
                  <img 
                    src={member.image} 
                    alt={member.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[85%] bg-white py-2 px-4 rounded-[2rem] shadow-md text-center">
                    <span className="font-semibold text-primary text-base sm:text-lg whitespace-nowrap">{member.name}</span>
                  </div>
                </div>
                <p className="font-geist-mono text-[11px] uppercase tracking-[0.2em] text-primary/55">{member.role}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-12 pt-8 border-t border-dashed border-primary/20">
            <p className="font-geist-mono text-[11px] uppercase tracking-[0.2em] text-primary/55">
              Chicago-based team · Founder-funded
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
