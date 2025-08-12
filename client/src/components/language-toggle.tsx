import { useState } from "react";
import { Button } from "@/components/ui/button";

export function LanguageToggle() {
  const [currentLang, setCurrentLang] = useState<'en' | 'hi'>('en');

  const toggleLanguage = () => {
    setCurrentLang(prev => prev === 'en' ? 'hi' : 'en');
    // TODO: Implement actual language switching with i18next
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleLanguage}
      className="flex items-center space-x-2"
      data-testid="button-language-toggle"
    >
      <i className="fas fa-globe text-gray-600"></i>
      <span className="text-sm font-medium text-gray-700">
        {currentLang === 'en' ? 'EN/हिं' : 'हिं/EN'}
      </span>
    </Button>
  );
}
