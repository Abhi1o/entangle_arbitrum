"use client";

import { useModal } from "@getpara/react-sdk";
import { Button } from "@/components/ui/button";
import { ArrowDownToLine, ArrowUpFromLine, ShoppingCart } from "lucide-react";

export function FundsManagementButtons() {
  const { openModal } = useModal();

  return (
    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
      {/* Buy Crypto Button */}
      <Button
        onClick={() => openModal({ step: "ADD_FUNDS_BUY" })}
        className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 shadow-md hover:shadow-lg"
      >
        <ShoppingCart className="h-4 w-4" />
        <span>Buy Crypto</span>
      </Button>

      {/* Receive Crypto Button */}
      <Button
        onClick={() => openModal({ step: "ADD_FUNDS_RECEIVE" })}
        className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all duration-200 shadow-md hover:shadow-lg"
      >
        <ArrowDownToLine className="h-4 w-4" />
        <span>Receive Crypto</span>
      </Button>

      {/* Withdraw Crypto Button */}
      <Button
        onClick={() => openModal({ step: "ADD_FUNDS_WITHDRAW" })}
        className="flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all duration-200 shadow-md hover:shadow-lg"
      >
        <ArrowUpFromLine className="h-4 w-4" />
        <span>Withdraw Crypto</span>
      </Button>
    </div>
  );
}
