import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingCart, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api, endpoints } from '../api/api';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const [isAdding, setIsAdding] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Check if product is favorited on component mount
  useEffect(() => {
    if (!isAuthenticated) {
      setIsFavorited(false);
      return;
    }

    const checkFavorite = async () => {
      try {
        const response = await api.get(endpoints.favorites.check(product.id));
        setIsFavorited(response.data.is_favorited);
      } catch (error) {
        console.error('Failed to check favorite status:', error);
        setIsFavorited(false);
      }
    };

    checkFavorite();
  }, [product.id, isAuthenticated]);

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      // Redirect to login if not authenticated
      window.location.href = '/login';
      return;
    }

    try {
      if (isFavorited) {
        // Remove from favorites
        await api.delete(endpoints.favorites.remove(product.id));
        setIsFavorited(false);
      } else {
        // Add to favorites
        await api.post(endpoints.favorites.add(product.id));
        setIsFavorited(true);
      }
      
      // Dispatch custom event to update header count in real-time
      window.dispatchEvent(new CustomEvent('favoritesUpdated'));
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      // Optionally show error message to user
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      // Redirect to login if not authenticated
      window.location.href = '/login';
      return;
    }

    setIsAdding(true);
    try {
      await addToCart(product.id, 1);
    } catch (error) {
      console.error('Failed to add to cart:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const renderRating = (rating, reviewCount) => {
    if (!rating) return null;

    return (
      <div className="flex items-center space-x-1">
        <Star size={13} className="text-amber-400 fill-current" />
        <span className="text-xs font-medium text-gray-700">{Number(rating).toFixed(1)}</span>
        {typeof reviewCount === 'number' && reviewCount > 0 && (
          <span className="text-xs text-gray-400">({reviewCount})</span>
        )}
      </div>
    );
  };

  return (
    <div className="product-card group h-full flex flex-col">
      {/* Product Image */}
      <div className="relative overflow-hidden bg-gray-100 aspect-[4/3]">
        <Link to={`/products/${product.id}`} className="block w-full h-full">
          {product.image_url && !imageError ? (
            <img
              src={product.image_url}
              alt={product.name}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
            </div>
          )}
        </Link>
        
        {/* Wishlist Button - Only show when logged in */}
        {isAuthenticated && (
          <button 
            onClick={handleToggleFavorite}
            className={`absolute top-2 right-2 p-1.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-all duration-200 ${
              isFavorited 
                ? 'bg-red-500 hover:bg-red-600 opacity-100' 
                : 'bg-white/90 hover:bg-white'
            }`}
            title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart 
              size={15} 
              className={`${
                isFavorited 
                  ? 'text-white fill-current' 
                  : 'text-gray-600'
              }`} 
            />
          </button>
        )}
        
        {/* Stock Badge */}
        {product.stock <= 10 && product.stock > 0 && (
          <span className="absolute top-2 left-2 badge badge-warning">
            Low Stock
          </span>
        )}
        {product.stock === 0 && (
          <span className="absolute top-2 left-2 badge badge-error">
            Out of Stock
          </span>
        )}
      </div>

      {/* Product Info */}
      <div className="p-3.5 flex flex-col flex-1">
        {/* Category & Rating */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[11px] uppercase tracking-wide text-primary-600 font-semibold truncate">
            {product.category}
          </span>
          {renderRating(product.rating, product.review_count)}
        </div>

        {/* Product Name */}
        <Link to={`/products/${product.id}`} className="mb-3">
          <h3 className="text-sm font-semibold text-gray-900 line-clamp-2 min-h-[2.5rem] leading-snug hover:text-primary-600 transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Price + Add to Cart */}
        <div className="mt-auto pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
          <span className="text-base font-bold text-gray-900">
            {formatPrice(product.price)}
          </span>

          <button
            onClick={handleAddToCart}
            disabled={isAdding || product.stock === 0}
            className={`inline-flex items-center justify-center space-x-1.5 py-1.5 px-3 rounded-lg text-xs font-medium transition-all duration-200 ${
              product.stock === 0
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                : 'bg-primary-600 hover:bg-primary-700 text-white'
            }`}
          >
            {isAdding ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <ShoppingCart size={14} />
                <span>{product.stock === 0 ? 'Sold Out' : 'Add'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;



