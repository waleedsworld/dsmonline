import { MessageSquare } from "lucide-react";

const FloatingChatButton = () => {
  return (
    <button
      type="button"
      aria-label="Chat with an expert"
      className="fixed bottom-8 right-8 bg-crimson text-[#FEFEFE] p-4 rounded-full shadow-crimson-glow hover:bg-crimson-dark hover:shadow-crimson-glow-lg transition-all duration-500 z-40 group flex items-center gap-0 hover:gap-3 overflow-hidden"
    >
      <MessageSquare className="w-5 h-5" aria-hidden="true" />
      <span className="max-w-0 group-hover:max-w-xs transition-all duration-500 ease-in-out whitespace-nowrap text-sm font-semibold opacity-0 group-hover:opacity-100">
        Chat with Expert
      </span>
    </button>
  );
};

export default FloatingChatButton;
