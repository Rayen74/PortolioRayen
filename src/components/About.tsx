import React from 'react';
import { Terminal, Cpu, Lightbulb, ShieldCheck, Award, GraduationCap, Users, Layers, Sparkles } from 'lucide-react';

export const About: React.FC = () => {
  return (
    <section id="about" className="py-24 px-6 md:px-12 relative scroll-mt-16">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-cyan-400 uppercase tracking-widest mb-3">
            <span className="w-6 h-px bg-cyan-400" />
            <span>About Rayen Chaaben</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-4 tracking-tight">
            Turning Ideas Into <span className="gradient-mint">Useful Products.</span>
          </h2>
          <p className="text-base sm:text-lg text-gray-300 leading-relaxed font-sans">
            I enjoy building digital experiences that combine clean engineering, thoughtful design, and practical problem-solving. Driven by an active interest in green entrepreneurship and sustainable technology, I have participated in several competitive hackathons, applying modern full-stack development to clean, scalable innovations.
          </p>
        </div>

        {/* 2-TIER SYNCHRONIZED GRID ALIGNMENT */}

        {/* TIER 1 (TOP ROW): Academic & Engineering Journey (7 cols) + Key Highlights (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mb-6">
          {/* Left: Academic & Engineering Journey (7 cols, p-7) */}
          <div className="lg:col-span-7 glass-card rounded-2xl p-7 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white flex items-center gap-2.5">
                  <GraduationCap className="w-5 h-5 text-cyan-400" />
                  <span>Academic & Engineering Journey</span>
                </h3>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/30">
                  Engineering Track
                </span>
              </div>

              <div className="space-y-3.5 text-sm sm:text-[15px] text-gray-300 leading-relaxed font-sans">
                <p>
                  Currently pursuing an engineering degree at <strong className="text-white font-semibold">ISIMS Sfax</strong> (Higher Institute of Computer Science and Multimedia of Sfax), I cultivate a balanced discipline across front-end web engineering, distributed backends, and practical machine learning.
                </p>
                <p>
                  Driven by an active interest in green entrepreneurship and sustainable technology, I have participated in several competitive hackathons, applying modern full-stack development to clean, scalable innovations.
                </p>
                <p>
                  Beyond coursework, I develop full-stack platforms, autonomous workflow orchestration with <span className="text-cyan-300 font-mono">n8n</span> and Python, and civic applications engineered for production reliability and measurable impact.
                </p>
              </div>
            </div>

            <div className="pt-4 mt-5 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-gray-400">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                ISIMS Sfax · Software Engineering
              </span>
              <span className="text-cyan-300/80">Bac+5 Track (Sep 2025 – Present)</span>
            </div>
          </div>

          {/* Right: Key Highlights (5 cols, p-7) */}
          <div className="lg:col-span-5 glass-card rounded-2xl p-7 border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-5">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <Award className="w-4 h-4 text-cyan-400" />
                  <span>Key Highlights</span>
                </h4>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                  Milestones
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5 pb-4 border-b border-white/5">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-400/30 text-purple-300 flex-shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h5 className="text-sm font-bold text-white">3rd Place · CS SYP HIZE</h5>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300">Hackathon</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                      Engineered Candidate Registration Automation Agent with automated QR generation and email dispatch in under 24 hours.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pb-4 border-b border-white/5">
                  <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 flex-shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h5 className="text-sm font-bold text-white">AI Night Challenge 24h</h5>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300">MVP</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                      Built the ARSII Mobile MVP with React Native, Node.js, and PostgreSQL in a continuous 24-hour sprint.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-xl bg-[#00ffaa]/10 border border-[#00ffaa]/30 text-[#00ffaa] flex-shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h5 className="text-sm font-bold text-white">JCI Sakiet Ezzit Member</h5>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#00ffaa]/20 text-[#00ffaa]">3+ Years</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                      Active for 3+ years contributing leadership, team coordination, and civic technology initiatives in Sfax.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-white/5 flex items-center justify-between text-xs font-mono text-gray-400">
              <span>Civic Engagement</span>
              <span className="text-[#00ffaa] font-medium">Treasurer (2024)</span>
            </div>
          </div>
        </div>

        {/* TIER 2 (BOTTOM ROW): 3 Engineering Pillars (7 cols, p-5) + 3 Quick Stat Cards (5 cols, p-5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: 3 Core Engineering Pillars (7 cols, p-5) */}
          <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            <div className="glass-card rounded-xl p-5 border border-cyan-500/20 flex flex-col justify-between h-full">
              <div>
                <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400 mb-3">
                  <Terminal className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-white mb-1.5">Code as Craft</h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Rigorous type safety, modular architectures, and zero superfluous dependencies.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 text-[11px] font-mono text-cyan-300/80">
                TypeScript · Scalable APIs
              </div>
            </div>

            <div className="glass-card rounded-xl p-5 border border-purple-500/20 flex flex-col justify-between h-full">
              <div>
                <div className="w-9 h-9 rounded-lg bg-purple-500/10 border border-purple-400/30 flex items-center justify-center text-purple-300 mb-3">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-white mb-1.5">Human First</h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Sub-second interactions, fluid mobile gestures, and WCAG AA accessibility standards.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 text-[11px] font-mono text-purple-300/80">
                UX · Ergonomics · Speed
              </div>
            </div>

            <div className="glass-card rounded-xl p-5 border border-[#00ffaa]/20 flex flex-col justify-between h-full">
              <div>
                <div className="w-9 h-9 rounded-lg bg-[#00ffaa]/10 border border-[#00ffaa]/30 flex items-center justify-center text-[#00ffaa] mb-3">
                  <Cpu className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-white mb-1.5">Applied AI</h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Integrating autonomous n8n workflows and machine intelligence to solve concrete operational bottlenecks.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 text-[11px] font-mono text-[#00ffaa]/80">
                Agents · Machine Learning
              </div>
            </div>
          </div>

          {/* Right: 3 Quick Stat Cards (5 cols, p-5) */}
          <div className="lg:col-span-5 grid grid-cols-3 gap-3 sm:gap-4 items-stretch text-center">
            <div className="glass-card p-5 rounded-xl border border-white/10 flex flex-col justify-between items-center text-center h-full hover:border-cyan-400/40 hover:shadow-[0_0_15px_rgba(0,255,255,0.15)] transition-all">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400 mb-2">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-cyan-400">9+</div>
                <div className="text-[11px] text-gray-300 uppercase tracking-wider font-mono font-medium mt-1">Projects</div>
              </div>
              <div className="text-[10px] font-mono text-cyan-300/70 mt-2">CleanTech · Web · AI</div>
            </div>

            <div className="glass-card p-5 rounded-xl border border-white/10 flex flex-col justify-between items-center text-center h-full hover:border-purple-400/40 hover:shadow-[0_0_15px_rgba(168,85,247,0.15)] transition-all">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-400/30 flex items-center justify-center text-purple-400 mb-2">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-purple-400">5</div>
                <div className="text-[11px] text-gray-300 uppercase tracking-wider font-mono font-medium mt-1">Certifs</div>
              </div>
              <div className="text-[10px] font-mono text-purple-300/70 mt-2">DevMastery · Stanford · n8n</div>
            </div>

            <div className="glass-card p-5 rounded-xl border border-white/10 flex flex-col justify-between items-center text-center h-full hover:border-[#00ffaa]/40 hover:shadow-[0_0_15px_rgba(0,255,170,0.15)] transition-all">
              <div className="w-8 h-8 rounded-lg bg-[#00ffaa]/10 border border-[#00ffaa]/30 flex items-center justify-center text-[#00ffaa] mb-2">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#00ffaa]">3 Yrs</div>
                <div className="text-[11px] text-gray-300 uppercase tracking-wider font-mono font-medium mt-1">Community</div>
              </div>
              <div className="text-[10px] font-mono text-[#00ffaa]/70 mt-2">JCI Leadership</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;

