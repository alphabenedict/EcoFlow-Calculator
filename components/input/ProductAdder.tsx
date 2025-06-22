
import React, { useState, useEffect, useCallback } from 'react';
import { Product, ProductCategory } from '../../types';
import { Select } from '../common/Select';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

interface ProductAdderProps {
  categorizedProducts: ProductCategory[];
  onProductAdd: (productId: string, quantity: number) => void;
}

export const ProductAdder: React.FC<ProductAdderProps> = ({ categorizedProducts, onProductAdd }) => {
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (selectedCategoryName) {
      const category = categorizedProducts.find(cat => cat.name === selectedCategoryName);
      setAvailableProducts(category ? category.products : []);
      setSelectedProductId(''); 
    } else {
      setAvailableProducts([]);
      setSelectedProductId('');
    }
  }, [selectedCategoryName, categorizedProducts]);

  const handleAddClick = () => {
    if (selectedProductId && quantity > 0) {
      onProductAdd(selectedProductId, quantity);
    }
  };

  const categoryOptions = [{ value: '', label: 'Select Category...' }].concat(
    categorizedProducts.map(cat => ({ value: cat.name, label: cat.name }))
  );

  const productOptions = [{ value: '', label: 'Select Product...' }].concat(
    availableProducts.map(prod => ({ value: prod.id, label: prod.name }))
  );

  return (
    <Card title="Add Products to Quote">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <Select
          label="Product Category"
          options={categoryOptions}
          value={selectedCategoryName}
          onChange={(e) => setSelectedCategoryName(e.target.value)}
          id="product-category-select"
        />
        <Select
          label="Product"
          options={productOptions}
          value={selectedProductId}
          onChange={(e) => setSelectedProductId(e.target.value)}
          id="product-select"
          disabled={!selectedCategoryName || availableProducts.length === 0}
        />
        <Input
          label="Quantity"
          type="number"
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
          min="1"
          id="product-quantity-input"
          disabled={!selectedProductId}
          helperText={!selectedProductId ? "Select a product first" : ""}
        />
        <Button 
          onClick={handleAddClick} 
          disabled={!selectedProductId || quantity <= 0}
          className="h-10 self-end w-full md:w-auto" // Ensure button height matches inputs
          variant="primary"
        >
          Add to Quote
        </Button>
      </div>
    </Card>
  );
};