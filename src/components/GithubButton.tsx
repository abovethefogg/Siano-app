import { useState } from 'react';
import { Github } from 'lucide-react';

const GithubButton = () => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="fixed bottom-8 right-8 z-50">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
          h-16 rounded-full border border-white/[0.12]
          flex items-center hover:border-white/30 hover:scale-105
          ${isExpanded ? 'w-80 px-6 justify-start gap-4' : 'w-16 justify-center'}
        `}
        style={{
          background: 'rgba(255, 255, 255, 0.08)',
          backdropFilter: 'blur(40px) saturate(120%)',
          WebkitBackdropFilter: 'blur(40px) saturate(120%)',
          boxShadow: `
            0 2px 8px 0 rgba(0, 0, 0, 0.3),
            inset 0 1px 0 0 rgba(255, 255, 255, 0.1)
          `,
          transition: 'all 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)'
        }}
      >
        <div 
          style={{
            transform: isExpanded ? 'rotate(360deg)' : 'rotate(0deg)',
            transition: 'transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}
        >
          <Github className="w-7 h-7 text-white/70 flex-shrink-0" />
        </div>
        
        <div 
          style={{
            overflow: 'hidden',
            maxWidth: isExpanded ? '240px' : '0px',
            opacity: isExpanded ? 1 : 0,
            transform: isExpanded ? 'translateX(0)' : 'translateX(-10px)',
            transition: `
              max-width 0.7s cubic-bezier(0.34, 1.56, 0.64, 1),
              opacity 0.5s ease 0.2s,
              transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)
            `
          }}
        >
          <a
            href="https://github.com/abovethefogg"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white/80 whitespace-nowrap hover:text-white"
            onClick={(e) => e.stopPropagation()}
            dir="ltr"
            style={{
              transition: 'color 0.3s ease',
              fontSize: '15px'
            }}
          >
            Designed by{' '}
            <span 
              style={{
                background: 'linear-gradient(135deg, #3D5AFE, #00E5FF)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                transition: 'all 0.3s ease'
              }}
            >
              @abovethefogg
            </span>
          </a>
        </div>
      </button>
    </div>
  );
};

export default GithubButton;
