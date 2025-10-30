// components/home-page/FAQ.tsx
'use client';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import Container from '../layout/container';

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqData = [
    {
      category: "Getting Started",
      questions: [
        {
          question: "How do I create my first time auction?",
          answer: "Connect your wallet, fill out a simple form with your expertise, set a reserve price, and publish your auction. The entire process takes under 5 minutes. Your auction goes live immediately and starts receiving bids from interested buyers."
        },
        {
          question: "What should I set as my reserve price?",
          answer: "Start with your current hourly rate or slightly higher. The market will determine the final value through competitive bidding. You can always adjust for future auctions based on demand and success rates."
        },
        {
          question: "How do I get paid after a meeting?",
          answer: "Payment is automatic! Once the meeting is completed and the NFT is burned, funds are instantly transferred to your wallet minus our 2.5% platform fee. No manual processing or waiting periods."
        },
        {
          question: "Can I cancel an auction if no one bids?",
          answer: "Yes, you can cancel auctions before they end if no bids are placed. However, once someone bids, the auction must run its course to ensure fairness to all participants."
        }
      ]
    },
    
  ];

  const toggleFAQ = (categoryIndex: number, questionIndex: number) => {
    const currentIndex = `${categoryIndex}-${questionIndex}`;
    setOpenIndex(openIndex === (currentIndex as unknown as number) ? null : (currentIndex as unknown as number));
  };

  return (
    <section className="mt-16 md:mt-32 lg:mt-40 px-4 md:px-8 lg:px-16 xl:px-24">
      <Container>
        <div className="text-center mb-12">
          <h2 className="mb-4 sm:text-d2 text-titlel font-[700] text-gradient-headings">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-white/70 max-w-2xl mx-auto">
            Everything you need to know about time trading on our platform
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          {faqData.map((category, categoryIndex) => (
            <div key={categoryIndex} className="mb-8">
             
              
              <div className="space-y-4">
                {category.questions.map((item, questionIndex) => {
                  const currentIndex = `${categoryIndex}-${questionIndex}`;
                  const isOpen = openIndex === (currentIndex as unknown as number);
                  
                  return (
                    <div
                      key={questionIndex}
                      className="group relative rounded-3xl p-[1px] bg-gradient-to-br from-white/10 via-transparent to-white/5 hover:from-white/20 hover:to-white/10 transition-all duration-500 hover:scale-[1.01]"
                    >
                      <div className="relative rounded-3xl overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 hover:bg-white/10 transition-all duration-300">
                        {/* Animated background */}
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-blue-500/10 to-purple-500/10"></div>
                        
                        {/* Grid pattern overlay */}
                        <div className="pointer-events-none absolute inset-0 opacity-5 bg-[radial-gradient(rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:20px_20px] group-hover:opacity-10 transition-opacity duration-500"></div>
                        
                        <button
                          onClick={() => toggleFAQ(categoryIndex, questionIndex)}
                          className="w-full p-6 text-left flex items-center justify-between group-hover:bg-white/5 transition-all duration-300 relative z-10"
                        >
                          <h4 className="text-lg font-medium text-white/90 group-hover:text-white transition-colors pr-4 leading-relaxed">
                            {item.question}
                          </h4>
                          <div className="flex-shrink-0 p-2 rounded-xl bg-white/10 group-hover:bg-white/20 transition-all duration-300 group-hover:scale-110">
                            {isOpen ? (
                              <ChevronUp className="w-5 h-5 text-white/70 group-hover:text-white transition-colors" />
                            ) : (
                              <ChevronDown className="w-5 h-5 text-white/70 group-hover:text-white transition-colors" />
                            )}
                          </div>
                        </button>
                        
                        <div className={`overflow-hidden transition-all duration-500 ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                          <div className="px-6 pb-6 relative z-10">
                            <div className="pt-4 border-t border-white/10">
                              <p className="text-white/70 leading-relaxed text-sm">
                                {item.answer}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Contact Support */}
        
      </Container>
    </section>
  );
};

export default FAQ;