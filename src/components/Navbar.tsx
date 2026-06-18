import React, { useState } from 'react';
import { ShoppingBag, Menu, X, Landmark, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NavbarProps {
  cartItemCount: number;
  onCartToggle: () => void;
  onAdminToggle: () => void;
  isAdminLoggedIn: boolean;
  onScrollToSection: (sectionId: string) => void;
}

export default function Navbar({
  cartItemCount,
  onCartToggle,
  onAdminToggle,
  isAdminLoggedIn,
  onScrollToSection,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const menuItems = [
    { label: 'Início', id: 'hero' },
    { label: 'Vitrine', id: 'vitrine' },
    { label: 'Sobre', id: 'sobre' },
    { label: 'Contato', id: 'contato' }
  ];

  const handleItemClick = (id: string) => {
    setMobileMenuOpen(false);
    onScrollToSection(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-sleek-dark/5 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Mobile hamburger button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-sleek-dark hover:text-sleek-gold focus:outline-none transition-colors"
              id="mobile-menu-btn"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-10">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id)}
                className="text-xs tracking-[0.2em] uppercase font-light text-sleek-dark hover:text-sleek-gold transition-all duration-200 cursor-pointer"
                id={`nav-item-${item.id}`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Premium Metallic Centered Logo */}
          <div className="flex-1 flex justify-center items-center">
            <button 
              onClick={() => onScrollToSection('hero')} 
              className="flex items-center gap-2 group focus:outline-none"
              id="nav-brand-logo"
            >
              <div className="relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-sleek-gold via-neutral-100 to-sleek-dark shadow-xs group-hover:shadow-sleek-gold/20 transition-all duration-500 overflow-hidden">
                <div className="w-full h-full rounded-full bg-sleek-dark overflow-hidden">
                  <img
                    src="https://i.postimg.cc/vH2wKCnX/470207082-1133105288816398-3468453356858736987-n.jpg"
                    alt="Wiggly Logo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="flex flex-col items-start translate-y-0.5">
                <span className="font-serif text-lg tracking-[0.15em] uppercase font-light text-sleek-dark group-hover:text-sleek-gold transition-colors">
                  Wiggly
                </span>
                <span className="text-[7px] tracking-[0.3em] uppercase text-neutral-400 font-semibold">
                  Moda Feminina
                </span>
              </div>
            </button>
          </div>

          {/* Quick Actions Indicators */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Quick Admin Indicator if logged in */}
            {isAdminLoggedIn && (
              <button
                onClick={onAdminToggle}
                className="flex items-center gap-1.5 px-3 py-1 bg-sleek-cream border border-sleek-gold/30 text-[10px] uppercase font-semibold tracking-wider text-sleek-gold hover:bg-sleek-gold hover:text-sleek-cream transition-colors"
                title="Painel do Administrador Logado"
                id="nav-quick-admin"
              >
                <Landmark className="h-3 w-3" />
                <span className="hidden sm:inline">Admin Ativo</span>
              </button>
            )}

            {/* Shopping Bag Button */}
            <button
              onClick={onCartToggle}
              className="relative p-2.5 bg-[#F9F7F2] hover:bg-sleek-dark hover:text-sleek-cream text-sleek-dark border border-sleek-dark/10 transition-all cursor-pointer"
              id="nav-cart-btn"
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              <AnimatePresence>
                {cartItemCount > 0 && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-sleek-dark text-sleek-cream text-[9px] font-bold"
                  >
                    {cartItemCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Menu Dropdown with smooth height transition */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-sleek-dark/5 bg-white overflow-hidden"
          >
            <div className="px-4 py-4 space-y-2">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className="block w-full text-left py-3 px-4 font-light text-sm tracking-widest text-[#1a1a1a] hover:bg-sleek-cream hover:text-sleek-gold transition"
                  id={`mobile-nav-item-${item.id}`}
                >
                  {item.label}
                </button>
              ))}
              
              <div className="border-t border-sleek-dark/5 pt-3 mt-3 px-4">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onAdminToggle();
                  }}
                  className="flex items-center gap-2 py-3 text-xs tracking-widest uppercase text-neutral-500 hover:text-sleek-gold"
                  id="mobile-nav-admin"
                >
                  <User className="h-4 w-4" />
                  {isAdminLoggedIn ? "Ver Painel Admin" : "Área do Administrador"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
