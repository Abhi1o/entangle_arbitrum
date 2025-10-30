// components/home-page/FeaturesShowcase.tsx
'use client';
import { useState } from 'react';
import { 
  Clock, 
  Shield, 
  Users, 
  Zap, 
  Lock, 
  TrendingUp,
  DollarSign,
  Timer,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Target
} from 'lucide-react';
import Container from '../layout/container';

const FeaturesShowcase = () => {
  const [hoveredFeature, setHoveredFeature] = useState<number | null>(null);

  const features = [
    {
      icon: Clock,
      title: "Live Auction Bidding",
      description: "Real-time bidding with anti-sniping protection",
      action: "Start Bidding",
      stats: "2.3s avg response time",
      detail: "Advanced blockchain technology ensures fair, transparent auctions with automatic time extensions when bids come in the final moments",
      gradient: "from-blue-500/20 to-cyan-500/20",
      accent: "text-blue-400"
    },
    {
      icon: DollarSign,
      title: "Instant Payouts",
      description: "Get paid immediately after meetings",
      action: "View Earnings",
      stats: "0.1s settlement time",
      detail: "Automated payment processing with 2.5% platform fee. Funds are transferred directly to your wallet upon meeting completion",
      gradient: "from-green-500/20 to-emerald-500/20",
      accent: "text-green-400"
    },
    {
      icon: Users,
      title: "Expert Marketplace",
      description: "Connect with verified professionals",
      action: "Browse Experts",
      stats: "500+ active experts",
      detail: "Access to verified professionals and thought leaders across all industries. Each expert is verified and has a proven track record",
      gradient: "from-purple-500/20 to-pink-500/20",
      accent: "text-purple-400"
    },
    {
      icon: Lock,
      title: "NFT Meeting Passes",
      description: "Burn-to-access digital credentials",
      action: "View Passes",
      stats: "100% fraud-proof",
      detail: "Unique NFT tokens provide secure, verifiable access to exclusive meetings. One-time use prevents unauthorized access",
      gradient: "from-indigo-500/20 to-blue-500/20",
      accent: "text-indigo-400"
    },
    {
      icon: Timer,
      title: "Smart Scheduling",
      description: "Automated meeting coordination",
      action: "Schedule Now",
      stats: "99.9% uptime",
      detail: "Intelligent scheduling system that automatically coordinates meeting times, sends reminders, and handles timezone conversions",
      gradient: "from-orange-500/20 to-red-500/20",
      accent: "text-orange-400"
    },
    {
      icon: TrendingUp,
      title: "Performance Analytics",
      description: "Track your time trading success",
      action: "View Dashboard",
      stats: "Real-time insights",
      detail: "Comprehensive analytics showing your earnings, bid success rate, popular time slots, and market trends to optimize your strategy",
      gradient: "from-teal-500/20 to-green-500/20",
      accent: "text-teal-400"
    }
  ];

  return (
    <section className="mt-16 md:mt-32 lg:mt-40 px-4 md:px-8 lg:px-16 xl:px-24">
      <Container>
        <div className="text-center mb-12">
          <h2 className="mb-4 sm:text-d2 text-titlel font-[700] text-gradient-headings">
            Platform Features
          </h2>
          <p className="text-lg text-white/70 max-w-2xl mx-auto">
            Built for the future of time trading with cutting-edge blockchain technology
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group relative rounded-3xl p-[1px] bg-gradient-to-br from-white/10 via-transparent to-white/5 hover:from-white/20 hover:to-white/10 transition-all duration-500 hover:scale-[1.02]"
              onMouseEnter={() => setHoveredFeature(index)}
              onMouseLeave={() => setHoveredFeature(null)}
            >
              <div className={`relative rounded-3xl overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 h-full p-6 transition-all duration-300 ${hoveredFeature === index ? 'bg-white/10' : ''}`}>
                {/* Animated background gradient */}
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br ${feature.gradient}`}></div>
                
                {/* Grid pattern overlay */}
                <div className="pointer-events-none absolute inset-0 opacity-5 bg-[radial-gradient(rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:20px_20px] group-hover:opacity-10 transition-opacity duration-500"></div>
                
                {/* Animated border glow */}
                <div className={`absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-r ${feature.gradient} blur-sm -z-10`}></div>
                
                <div className="relative z-10">
                  {/* Header with icon and stats */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl bg-white/10 group-hover:bg-white/20 transition-all duration-300 group-hover:scale-110 ${feature.accent}`}>
                        <feature.icon className="w-6 h-6 text-white/90 group-hover:text-white transition-colors" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-white/90 group-hover:text-white transition-colors">
                          {feature.title}
                        </h3>
                        <div className={`text-xs ${feature.accent} font-medium mt-1`}>
                          {feature.stats}
                        </div>
                      </div>
                    </div>
                    
                    {/* Action button */}
                    <button className={`px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white/70 hover:text-white transition-all duration-300 group-hover:scale-105 ${hoveredFeature === index ? 'opacity-100' : 'opacity-0'}`}>
                      {feature.action}
                    </button>
                  </div>
                  
                  <p className="text-white/70 mb-4 group-hover:text-white/90 transition-colors leading-relaxed">
                    {feature.description}
                  </p>
                  
                  {/* Detailed description with animation */}
                  <div className={`text-sm text-white/60 group-hover:text-white/80 transition-all duration-500 ${hoveredFeature === index ? 'opacity-100 max-h-32' : 'opacity-0 max-h-0'} overflow-hidden`}>
                    {feature.detail}
                  </div>
                  
                  {/* Animated progress indicator */}
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full bg-white/40 group-hover:bg-white/80 transition-all duration-300 ${hoveredFeature === index ? 'animate-pulse' : ''}`}></div>
                      <span className="text-xs text-white/50 group-hover:text-white/70 transition-colors">
                        {hoveredFeature === index ? 'Active feature' : 'Hover to explore'}
                      </span>
                    </div>
                    
                    {/* Arrow indicator */}
                    <ArrowRight className={`w-4 h-4 text-white/40 group-hover:text-white/70 transition-all duration-300 ${hoveredFeature === index ? 'translate-x-1' : ''}`} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
};

export default FeaturesShowcase;