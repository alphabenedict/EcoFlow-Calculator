import * as React from 'react';
import { Product, ProductCategory } from '../../types';
import { Select } from '../common/Select';
import { Input } from '../common/Input';
import { Button } from '../common/Button';

interface ProductAdderProps {
  categorizedProducts: ProductCategory[];
  onProductAdd: (productId: string, quantity: number) => void;
}

export const ProductAdder: React.FC<ProductAdderProps> = React.memo(({ categorizedProducts, onProductAdd }) => {
  const [selectedCategoryName, setSelectedCategoryName] = React.useState<string>('');
  const [selectedProductId, setSelectedProductId] = React.useState<string>('');
  const [quantity, setQuantity] = React.useState<number>(1);
  const [availableProducts, setAvailableProducts] = React.useState<Product[]>([]);

  React.useEffect(() => {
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
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <Select
          label="Product Category"
          options={categoryOptions}
          value={selectedCategoryName}
          onChange={(e) => setSelectedCategoryName(e.target.value)}
          id="product-category-select"
        />
        <div className="md:col-span-2">
            <Select
            label="Product"
            options={productOptions}
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            id="product-select"
            disabled={!selectedCategoryName || availableProducts.length === 0}
            />
        </div>
        <Input
          label="Quantity"
          type="number"
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
          min="1"
          id="product-quantity-input"
          disabled={!selectedProductId}
        />
      </div>
       <Button 
          onClick={handleAddClick} 
          disabled={!selectedProductId || quantity <= 0}
          className="w-full md:w-auto"
          variant="secondary"
        >
          + Add to Quote
        </Button>
    </div>
  );
});
