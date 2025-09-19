export default function ChatBubble({ role, text }) {
    const isUser = role === "user";
    return (
      <div className={`my-2 flex ${isUser ? "justify-end" : "justify-start"}`}>
        <div
          className={`rounded-2xl px-4 py-2 max-w-[75%] ${
            isUser ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-900"
          }`}
        >
          {text}
        </div>
      </div>
    );
  }
  