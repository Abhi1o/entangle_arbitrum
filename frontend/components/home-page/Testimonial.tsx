'use client';
import Image from "next/image";
import Container from "@/components/layout/container";


const Testimonial = () => {
  return (
    <section className="mt-16 md:mt-32 lg:mt-40 px-4 md:px-8 lg:px-16 xl:px-24">
      <Container className="container mx-auto">
        <h2 className="mb-6 sm:mb-8 sm:text-d2 text-titlel font-[700] text-center text-gradient-headings">We're hot on X</h2>

        {/* Mobile: Horizontal scrolling testimonials */}
        <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
          {[
            { name: "Elon Musk", text: "I just tried Entangle for the first time on Entangle." },
            {
              name: "Sachin Matta",
              text: "OMG, I can't believe this just used our service! Go check out Entangle now!",
            },
            { name: "Akshay Khurana", text: "OMG, I can't believe Sachin's tweet. This is copy crazy." },
            { name: "John Doe", text: "John's tweet goes here" },
          ].map((testimonial, i) => (
            <div key={i} className="flex-shrink-0 w-[280px] sm:w-full rounded-3xl p-8 sm:p-4 border-light bg-srf-l2">
              <div className="mb-2 sm:mb-4">
                <Image
                  src={`/assets/home-page/person.png`}
                  alt={`${testimonial.name} avatar`}
                  width={64}
                  height={64}
                  className="rounded-full sm:w-10 sm:h-10 w-auto h-auto"
                />
                <div className="mt-4 sm:text-sm font-[700] text-titlem">{testimonial.name}</div>
                <div className="mb-4 text-text-med text-bodys">@{testimonial.name}</div>
              </div>
              <p className="text-bodym text-text-med">{testimonial.text}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
};

export default Testimonial;
<section className="mt-12 sm:mt-16 px-4 md:px-8 lg:px-16 xl:px-24">
<div className="container mx-auto">
  <h2 className="mb-6 sm:mb-8 sm:text-d2 text-titlel font-[700] text-center text-gradient-headings">We're hot on X</h2>

  {/* Mobile: Horizontal scrolling testimonials */}
  <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
    {[
      { name: "Elon Musk", text: "I just tried Entangle for the first time on Entangle." },
      {
        name: "Sachin Matta",
        text: "OMG, I can't believe this just used our service! Go check out Entangle now!",
      },
      { name: "Akshay Khurana", text: "OMG, I can't believe Sachin's tweet. This is copy crazy." },
      { name: "John Doe", text: "John's tweet goes here" },
    ].map((testimonial, i) => (
      <div key={i} className="flex-shrink-0 w-[280px] sm:w-full rounded-3xl p-8 sm:p-4 border-light bg-srf-l2">
        <div className="mb-2 sm:mb-4">
          <Image
            src={`/assets/home-page/person.png`}
            alt={`${testimonial.name} avatar`}
            width={64}
            height={64}
            className="rounded-full sm:w-10 sm:h-10 w-auto h-auto"
          />
          <div className="mt-4 sm:text-sm font-[700] text-titlem">{testimonial.name}</div>
          <div className="mb-4 text-text-med text-bodys">@{testimonial.name}</div>
        </div>
        <p className="text-bodym text-text-med">{testimonial.text}</p>
      </div>
    ))}
  </div>
</div>
</section>
