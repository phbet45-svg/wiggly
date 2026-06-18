import React, { useState } from 'react';
import { Heart, Plus, Eye, Flame } from 'lucide-react';
import { motion } from 'motion/react';
import { Product } from '../types';

interface ProductCardProps {
  key?: React.Key;
  product: Product;
  onOpenDetails: (product: Product) => void;
  onAddToCart: (product: Product, size: string, color: string) => void;
}

export default function ProductCard({ product, onOpenDetails, onAddToCart }: ProductCardProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const isOutOfStock = product.stock <= 0;

  // Format currencies
  const formatBRL = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const handlesTouch = () => {
    if (product.images.length > 1) {
      setCurrentImageIndex((prev) => (prev === 0 ? 1 : 0));
    }
  };

  return (
    <motion.div
      className="group relative flex flex-col bg-white border border-sleek-dark/5 overflow-hidden transition-all duration-500 shadow-xs hover:border-sleek-gold/50"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.6 }}
      onMouseEnter={() => {
        setIsHovered(true);
        if (product.images.length > 1) setCurrentImageIndex(1);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        setCurrentImageIndex(0);
      }}
      id={`product-card-${product.id}`}
    >
      {/* Visual media container */}
      <div 
        onClick={() => onOpenDetails(product)}
        className="relative aspect-[3/4] bg-neutral-50 overflow-hidden cursor-pointer"
        onTouchStart={handlesTouch}
      >
        {/* Main/Hoverable Product image */}
        <img
          src={product.images[currentImageIndex] || "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=600"}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transform duration-1000 ease-out group-hover:scale-102"
          style={{ transitionProperty: 'transform, opacity' }}
        />

        {/* Golden translucent overlay on hover */}
        <div className="absolute inset-0 bg-sleek-dark/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Labels & Tags (Promo, Hot Deal, Out of Stock) */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10 pointer-events-none">
          {product.promoPrice && (
            <span className="flex items-center gap-1 px-2.5 py-1 bg-sleek-gold text-sleek-cream text-[9px] font-bold uppercase tracking-widest shadow-xs">
              <Flame className="h-3 w-3 fill-sleek-cream" />
              Oferta
            </span>
          )}
          {product.stock <= 3 && product.stock > 0 && (
            <span className="px-2.5 py-1 bg-sleek-dark/90 text-sleek-gold text-[9px] font-medium uppercase tracking-widest">
              Últimas {product.stock} peças!
            </span>
          )}
          {isOutOfStock && (
            <span className="px-2.5 py-1 bg-red-600 text-white text-[9px] font-bold uppercase tracking-widest">
              Esgotado
            </span>
          )}
        </div>

        {/* Quick View Floating Buttons (Desktop) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(product);
            }}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-sleek-cream text-sleek-dark text-[9px] uppercase tracking-widest font-semibold hover:bg-sleek-dark hover:text-sleek-cream shadow-sm transition"
            id={`quick-look-${product.id}`}
          >
            <Eye className="h-3.5 w-3.5" />
            Ver Detalhes
          </button>
        </div>
      </div>

      {/* Description & metadata panel */}
      <div className="p-4 flex flex-col flex-1 bg-white">
        {/* Category label */}
        <span className="text-[10px] tracking-widest uppercase text-neutral-400 font-semibold mb-1.5">
          {product.category}
        </span>

        {/* Product Title */}
        <h3 
          onClick={() => onOpenDetails(product)}
          className="font-serif text-sm text-sleek-dark hover:text-sleek-gold cursor-pointer font-light tracking-wide mb-1.5 line-clamp-1 transition-colors"
          id={`product-name-${product.id}`}
        >
          {product.name}
        </h3>

        {/* Sizes preview panel */}
        <div className="flex items-center gap-1 mb-3">
          <span className="text-[9px] text-neutral-400 mr-1 uppercase font-semibold">Tamanho:</span>
          {product.sizes.map((sz) => (
            <span 
              key={sz} 
              className="text-[9px] font-medium px-1.5 py-0.5 border border-neutral-100 text-neutral-600 bg-neutral-50"
            >
              {sz}
            </span>
          ))}
        </div>

        {/* pricing footer */}
        <div className="mt-auto pt-3 border-t border-neutral-100 flex items-center justify-between">
          <div className="flex flex-col">
            {product.promoPrice ? (
              <div className="flex flex-col">
                <span className="text-[10px] text-neutral-400 line-through font-light">
                  {formatBRL(product.price)}
                </span>
                <span className="font-serif text-sm font-semibold text-sleek-gold">
                  {formatBRL(product.promoPrice)}
                </span>
              </div>
            ) : (
              <span className="font-serif text-sm font-semibold text-sleek-dark">
                {formatBRL(product.price)}
              </span>
            )}
          </div>

          {/* Quick Add Button or Notification */}
          {!isOutOfStock ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                // Add first size and first color default
                onAddToCart(product, product.sizes[0] || 'U', product.colors[0] || 'Única');
              }}
              className="p-1 px-3 border border-sleek-dark text-[9px] font-bold uppercase tracking-widest text-sleek-dark hover:bg-sleek-dark hover:text-sleek-cream transition-colors duration-200"
              title="Adicionar tamanho padrão ao carrinho"
              id={`quick-add-${product.id}`}
            >
              <Plus className="inline h-3 w-3 -mt-0.5 mr-0.5" />
              Adicionar
            </button>
          ) : (
            <span className="text-[9px] text-red-500 bg-red-50 px-2 py-0.5 font-light uppercase tracking-widest">
              Esgotado
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
