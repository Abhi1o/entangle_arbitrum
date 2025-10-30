// components/home-page/SecurityTrust.tsx
'use client';
import React, { useState, useEffect } from 'react';
import { CheckCircle, Shield, Lock, Eye, Server, Zap, AlertTriangle, Clock, Users, DollarSign } from 'lucide-react';
import Container from '../layout/container';

const SecurityTrust = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const securityFeatures = [
    {
      icon: Shield,
      title: "Smart Contract Audited",
      description: "All contracts verified by leading security firms with comprehensive testing and formal verification methods.",
      status: "Verified",
      detail: "Contracts audited by ConsenSys Diligence and OpenZeppelin with zero critical vulnerabilities found.",
      metric: "100% Secure",
      color: "text-green-400",
      image: "https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=400&h=300&fit=crop&crop=center",
      visualDescription: "Advanced security protocols protecting your investments"
    },
    {
      icon: Lock,
      title: "Anti-Sniping Protection",
      description: "Advanced bidding protection prevents last-second manipulation through sophisticated time extension algorithms.",
      status: "Active",
      detail: "Automatic time extensions when bids come in final moments with configurable extension periods.",
      metric: "50 block extension",
      color: "text-blue-400",
      image: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=300&fit=crop&crop=center",
      visualDescription: "Real-time protection against unfair bidding practices"
    },
    {
      icon: Server,
      title: "Decentralized Infrastructure",
      description: "Built on Avalanche blockchain for maximum security with no single point of failure.",
      status: "Protected",
      detail: "No single point of failure, fully decentralized operations with 99.9% uptime guarantee.",
      metric: "99.9% Uptime",
      color: "text-purple-400",
      image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400&h=300&fit=crop&crop=center",
      visualDescription: "Distributed network ensuring maximum reliability"
    },
    {
      icon: Eye,
      title: "Transparent Operations",
      description: "All transactions publicly verifiable on blockchain with complete audit trails and immutable records.",
      status: "Public",
      detail: "Complete transparency with immutable transaction records accessible through blockchain explorers.",
      metric: "100% Transparent",
      color: "text-cyan-400",
      image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=300&fit=crop&crop=center",
      visualDescription: "Complete visibility into all platform operations"
    }
  ];

  
  // Auto-cycling carousel effect
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % securityFeatures.length);
      setProgress(0);
    }, 5000);

    return () => clearInterval(interval);
  }, [securityFeatures.length]);

  // Progress bar animation
  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 0;
        return prev + 1;
      });
    }, 50);

    return () => clearInterval(progressInterval);
  }, [currentIndex]);

  return (
    <section className="mt-16 md:mt-32 lg:mt-40 px-4 md:px-8 lg:px-16 xl:px-24">
      <Container className="container mx-auto">
        <div className="text-center mb-16">
          <h2 className="mb-4 sm:text-d2 text-titlel font-[700] text-gradient-headings">
            Security & Trust
          </h2>
          <p className="text-lg text-white/70 max-w-2xl mx-auto">
            Your time and money are protected by industry-leading security
          </p>
        </div>

        {/* Security Features - Clean List Design */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-12">
          {/* Left Side - Security Features List */}
          <div className="space-y-14">
            {securityFeatures.map((feature, index) => (
              <div 
                key={index}
                className={`relative pl-6 transition-all duration-500 ${
                  index === currentIndex ? 'opacity-100' : 'opacity-60'
                }`}
              >
                {/* Vertical Progress Line */}
                <div className={`absolute left-0 top-0 w-1 h-full rounded-full transition-all duration-500 ${
                  index === currentIndex 
                    ? 'bg-blue-500' 
                    : index < currentIndex 
                      ? 'bg-gray-400' 
                      : 'bg-gray-200'
                }`}></div>
                
                <div className="space-y-2">
                  <h3 className={`text-xl font-bold transition-colors duration-300 ${
                    index === currentIndex ? 'text-white' : 'text-gray-200'
                  }`}>
                    {feature.title}
                  </h3>
                  {index === currentIndex && (
                    <p className="text-base text-white/70 leading-relaxed">
                      {feature.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Right Side - Visual Representation */}
          <div className="relative">
            <div className="relative mx-auto w-80 h-[600px] bg-white rounded-3xl shadow-2xl border-4 border-blue-100 overflow-hidden">
              {/* Security Image */}
              <div className="relative h-full">
                <img 
                  src={securityFeatures[currentIndex].image}
                  alt={securityFeatures[currentIndex].title}
                  className="w-full h-full object-cover"
                />
                
                {/* Overlay Content */}
                <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-center p-6">
                  <div className="w-16 h-16 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                    {React.createElement(securityFeatures[currentIndex].icon, { className: "w-8 h-8 text-white" })}
                  </div>
                  
                  <h3 className="text-2xl font-bold text-white mb-3">
                    {securityFeatures[currentIndex].title}
                  </h3>
                  
                  <p className="text-base text-white leading-relaxed">
                    {securityFeatures[currentIndex].visualDescription}
                  </p>
                  
                  {/* Security Status */}
                  <div className="mt-6 flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 backdrop-blur-sm">
                    <div className="w-2 h-2 rounded-full bg-green-400"></div>
                    <span className="text-sm text-white font-medium">Active Protection</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

     
        
      </Container>
    </section>
  );
};

export default SecurityTrust;