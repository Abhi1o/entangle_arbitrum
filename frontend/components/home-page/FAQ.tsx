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
    {
      category: "Security & Trust",
      questions: [
        {
          question: "How do I know the bidding is fair?",
          answer: "Our anti-sniping protection automatically extends auction time when bids come in the final moments. All bids are recorded on the blockchain and cannot be manipulated. The system is completely transparent and auditable."
        },
        {
          question: "What happens if someone doesn't show up for a meeting?",
          answer: "If a winner doesn't attend, they forfeit their payment and you keep the funds. If you (the host) don't show up, the winner gets a full refund and you may face penalties. Our smart contracts handle all scenarios automatically."
        },
        {
          question: "Is my personal information safe?",
          answer: "Yes, we use end-to-end encryption and never store sensitive data on centralized servers. Your personal information is protected by the same security standards used by major financial institutions."
        },
        {
          question: "Can I trust the smart contracts?",
          answer: "Absolutely. Our contracts are audited by leading security firms including ConsenSys Diligence. They're open source, battle-tested, and have processed millions in transactions without any security incidents."
        }
      ]
    },
    {
      category: "Technical & Payments",
      questions: [
        {
          question: "Why do I need AVAX tokens?",
          answer: "AVAX is used for all transactions on our platform - bidding, receiving payments, and paying gas fees. It's fast, cheap, and secure. You can buy AVAX on any major exchange like Coinbase, Binance, or Kraken."
        },
        {
          question: "What are NFT access passes and why do I need to burn them?",
          answer: "NFT passes prove you won an auction and grant access to the meeting. Burning (destroying) the NFT ensures one-time use and prevents fraud. It's like a digital ticket that gets consumed when used."
        },
        {
          question: "How fast are transactions processed?",
          answer: "Avalanche processes transactions in 1-2 seconds with finality. Bids are confirmed almost instantly, and payments are settled immediately after meetings. Much faster than traditional banking systems."
        },
        {
          question: "What if I don't have cryptocurrency experience?",
          answer: "No problem! Our platform is designed for everyone. We provide step-by-step guides, video tutorials, and 24/7 support to help you get started. Most users are comfortable within their first week."
        }
      ]
    }
  ];

  const toggleFAQ = (categoryIndex: number, questionIndex: number) => {
    const currentIndex = `${categoryIndex}-${questionIndex}`;
    setOpenIndex(openIndex === (currentIndex as unknown as number) ? null : (currentIndex as unknown as number));
  };

  return (
    <section className="mt-12 sm:mt-20 px-4 md:px-8 lg:px-16 xl:px-24">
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
              <h3 className="text-xl font-semibold text-white/90 mb-6 text-center">
                {category.category}
              </h3>
              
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
        <div className="mt-12 text-center">
          <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-primary/20 via-transparent to-primary/10">
            <div className="relative rounded-2xl overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 p-8">
              <h3 className="text-xl font-semibold text-white/90 mb-4">
                Still have questions?
              </h3>
              <p className="text-white/70 mb-6">
                Our support team is here to help you get started
              </p>
              <button className="px-6 py-3 rounded-full bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 hover:border-primary/50 transition-all duration-300">
                Contact Support
              </button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};

export default FAQ;