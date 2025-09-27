import DashHeader from "@/components/layout/DashHeader";
import Container from "@/components/layout/container";
import Footer from "@/components/layout/footer";
import React from "react";

const MarketPlaceLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="min-h-screen text-gray-300 font-sans bg-gradient-to-br from-gray-900 via-black to-gray-900">
            <main>
                <DashHeader />
                <Container>{children}</Container>
                <Footer />
            </main>
        </div>
    );
};

export default MarketPlaceLayout;