import React, { useState } from 'react';
import { Mail, Github, Linkedin, MapPin, Copy, Check, Send, Clock, Sparkles } from 'lucide-react';

export const Contact: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    scope: 'Full-Stack Web App',
    message: '',
    website: '' // honeypot
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText('rayenchaaben0704@gmail.com');
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage(null);
    setIsError(false);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          scope: formData.scope,
          message: formData.message.trim(),
          website: formData.website || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to dispatch message');
      }

      setIsError(false);
      setStatusMessage(data.message || '✓ Thank you! Your message has been received. I will reply within 24 hours.');
      setFormData({ name: '', email: '', scope: 'Full-Stack Web App', message: '', website: '' });
      setTimeout(() => setStatusMessage(null), 8000);
    } catch (err: any) {
      setIsError(true);
      setStatusMessage(err.message || 'Failed to send message. Please try reaching me directly at rayenchaaben0704@gmail.com');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-24 px-6 md:px-12 relative scroll-mt-16">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="max-w-3xl mb-16">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-cyan-400 uppercase tracking-widest mb-3">
            <span className="w-6 h-px bg-cyan-400" />
            <span>Start a Conversation</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
            Have a Project in Mind? <br />
            <span className="gradient-mint">Let's Build Something Amazing.</span>
          </h2>
          <p className="text-base text-gray-400 mt-2">
            Whether you need a full-stack platform, a mobile application, or an intelligent workflow automation, my inbox is open.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Direct Details & Networks (5 cols, stretches to match right form card) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            {/* Top Card: Direct Contact (flex-1 flex flex-col justify-between) */}
            <div className="glass-card rounded-2xl p-6 sm:p-7 border border-white/10 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span>Direct Contact</span>
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                    Fast Response
                  </span>
                </div>

                <div className="space-y-3.5">
                  {/* Email */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 border border-white/5 hover:border-cyan-400/30 transition-colors">
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div className="p-2.5 rounded-lg bg-cyan-500/10 text-cyan-400 flex-shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 block">Email Address</span>
                        <span className="text-xs font-mono text-white font-medium truncate block">rayenchaaben0704@gmail.com</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                        Preferred
                      </span>
                      <button
                        onClick={copyEmail}
                        className="p-2 rounded-lg bg-white/5 border border-white/10 text-gray-300 hover:text-cyan-400 hover:border-cyan-400/40 transition-colors"
                        title="Copy email to clipboard"
                        aria-label="Copy email"
                      >
                        {copied ? <Check className="w-4 h-4 text-[#00ffaa]" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 border border-white/5 hover:border-purple-400/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-lg bg-pink-500/10 text-pink-400 flex-shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 block">Base Location</span>
                        <span className="text-xs font-sans text-white font-medium">Sfax, Tunisia (UTC+1)</span>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300 border border-purple-500/20 whitespace-nowrap">
                      Hybrid / Remote
                    </span>
                  </div>

                  {/* Availability */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 border border-white/5 hover:border-[#00ffaa]/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-lg bg-[#00ffaa]/10 text-[#00ffaa] flex-shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 block">Availability</span>
                        <span className="text-xs font-sans text-white font-medium">Response within 24 Hours</span>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#00ffaa]/10 text-[#00ffaa] border border-[#00ffaa]/30 flex items-center gap-1.5 whitespace-nowrap font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00ffaa] animate-pulse" />
                      Active
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer notice */}
              <div className="pt-4 mt-4 border-t border-white/5 flex items-center justify-between text-xs font-mono text-gray-400">
                <span>Alternance Contract</span>
                <span className="text-cyan-300">Open for Interviews</span>
              </div>
            </div>

            {/* Bottom Card: Professional Networks */}
            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-gray-400">
                  Professional Networks
                </h4>
                <span className="text-[10px] font-mono text-cyan-400/80">Verified Profiles</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <a
                  href="https://github.com/Rayen74"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-400/50 hover:bg-cyan-500/10 text-xs font-mono text-gray-300 hover:text-cyan-300 transition-all group"
                >
                  <div className="flex items-center gap-2.5">
                    <Github className="w-4 h-4 text-cyan-400" />
                    <span>GitHub</span>
                  </div>
                  <span className="text-[10px] text-gray-500 group-hover:text-cyan-300 transition-colors">↗</span>
                </a>

                <a
                  href="https://www.linkedin.com/in/rayen-chaaben-562581301/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:border-purple-400/50 hover:bg-purple-500/10 text-xs font-mono text-gray-300 hover:text-purple-300 transition-all group"
                >
                  <div className="flex items-center gap-2.5">
                    <Linkedin className="w-4 h-4 text-purple-400" />
                    <span>LinkedIn</span>
                  </div>
                  <span className="text-[10px] text-gray-500 group-hover:text-purple-300 transition-colors">↗</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form (7 cols, h-full flex flex-col justify-between) */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="glass-card rounded-2xl p-7 sm:p-8 border border-white/10 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-bold text-white">Send a Message</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00ffaa]/10 text-[#00ffaa] border border-[#00ffaa]/20">
                    Direct Dispatch
                  </span>
                </div>
                <p className="text-xs text-gray-400 mb-6 font-sans">
                  Tell me about your project scope, engineering requirements, or target timeline.
                </p>

                {statusMessage && (
                  <div
                    className={`mb-6 p-4 rounded-xl text-xs font-mono font-medium ${
                      isError
                        ? 'text-rose-400 bg-rose-500/10 border border-rose-500/30'
                        : 'text-[#00ffaa] bg-[#00ffaa]/10 border border-[#00ffaa]/30'
                    }`}
                  >
                    {statusMessage}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Honeypot field (hidden from real users, traps bots) */}
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className="opacity-0 absolute -left-[9999px] h-0 w-0 pointer-events-none"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1.5">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Alex Morgan"
                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-all font-sans"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="alex@company.com"
                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-all font-sans"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1.5">
                      Project Domain
                    </label>
                    <select
                      value={formData.scope}
                      onChange={(e) => setFormData({ ...formData, scope: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-all font-sans cursor-pointer"
                    >
                      <option value="Full-Stack Web App" className="bg-[#070c1b] text-white">Full-Stack Web App (React / Angular / Spring Boot / Node)</option>
                      <option value="Mobile Application" className="bg-[#070c1b] text-white">Mobile Application (React Native / iOS / Android)</option>
                      <option value="AI & Automation" className="bg-[#070c1b] text-white">AI Workflow Automation (n8n / Python / LLMs)</option>
                      <option value="Machine Learning" className="bg-[#070c1b] text-white">Machine Learning & Predictive Modeling</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1.5">
                      Project Overview
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Describe your goals, requirements, and preferred timeline..."
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-all font-sans resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-6 rounded-xl text-sm font-bold text-black bg-gradient-to-r from-cyan-400 to-[#00ffaa] hover:shadow-[0_0_24px_rgba(0,255,255,0.4)] disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    {isSubmitting ? (
                      <span>Transmitting message...</span>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Transmit Message</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              <div className="pt-4 mt-6 border-t border-white/5 text-[11px] font-mono text-gray-500 flex items-center justify-between">
                <span>Encrypted Client Transmission</span>
                <span className="text-[#00ffaa]">Status: Online</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
