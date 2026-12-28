import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useApp } from '@/contexts/AppContext';
import { toast } from 'sonner';
import { calculateProductPurchasePrices, getStockStatus, PurchasePriceMode } from '@/lib/productPricing';

interface ProductFormModalProps {
  onClose: () => void;
  product?: any;
}

export const ProductFormModal = ({ onClose, product }: ProductFormModalProps) => {
  const { categories, units, addProduct, updateProduct } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    name: product?.name || '',
    category_id: product?.category_id || '',
    unit_id: product?.unit_id || '',
    stock: product?.stock || 0,
    alert_threshold: product?.alert_threshold || 5,
    purchase_price_mode: 'unit' as PurchasePriceMode,
    purchase_price_amount: product?.buy_price || 0,
    sell_price: product?.sell_price || 0
  });

  let purchasePreview: ReturnType<typeof calculateProductPurchasePrices> | null = null;
  try {
    purchasePreview = calculateProductPurchasePrices(
      Number(formData.stock),
      Number(formData.purchase_price_amount),
      formData.purchase_price_mode
    );
  } catch {
    purchasePreview = null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.category_id || !formData.unit_id) {
      toast.error('Veuillez remplir tous les champs requis');
      return;
    }

    if (!Number.isInteger(Number(formData.stock)) || Number(formData.stock) < 0) {
      toast.error('La quantité en stock doit être un nombre entier positif ou nul.');
      return;
    }

    setIsSubmitting(true);
    
    try {
      const purchasePrices = calculateProductPurchasePrices(
        Number(formData.stock),
        Number(formData.purchase_price_amount),
        formData.purchase_price_mode
      );
      const productData = {
        name: formData.name,
        category_id: formData.category_id,
        unit_id: formData.unit_id,
        stock: Number(formData.stock),
        alert_threshold: Number(formData.alert_threshold),
        ...purchasePrices,
        sell_price: Number(formData.sell_price),
        status: getStockStatus(Number(formData.stock), Number(formData.alert_threshold))
      };

      if (product) {
        await updateProduct(product.id, productData);
        toast.success('Produit modifié avec succès');
      } else {
        await addProduct(productData);
        toast.success('Produit créé avec succès');
      }
      
      onClose();
    } catch (error) {
      console.error('Erreur lors de la soumission:', error);
      toast.error(error instanceof Error ? error.message : 'Erreur lors de la sauvegarde du produit.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (categories.length === 0 || units.length === 0) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuration requise</h3>
            <p className="text-gray-600 mb-4">
              Vous devez créer au moins une catégorie et une unité avant d'ajouter un produit.
            </p>
            <Button onClick={onClose} className="w-full">
              Fermer
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-background text-foreground shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/95 p-6 backdrop-blur">
          <div>
            <h3 className="text-lg font-semibold">
            {product ? 'Modifier le produit' : 'Nouveau Produit'}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">Renseignez le stock et son prix de revient.</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Fermer le formulaire"
            disabled={isSubmitting}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Nom du produit *</Label>
              <Input
                id="name"
                placeholder="Nom du produit"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <div>
              <Label htmlFor="category">Catégorie *</Label>
              <Select 
                value={formData.category_id} 
                onValueChange={(value) => handleChange('category_id', value)}
                disabled={isSubmitting}
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Sélectionner une catégorie" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="unit">Unité *</Label>
              <Select 
                value={formData.unit_id} 
                onValueChange={(value) => handleChange('unit_id', value)}
                disabled={isSubmitting}
              >
                <SelectTrigger id="unit">
                  <SelectValue placeholder="Sélectionner une unité" />
                </SelectTrigger>
                <SelectContent>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>{unit.name} ({unit.symbol})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="stock">Quantité en stock *</Label>
              <Input
                id="stock"
                type="number"
                placeholder="0"
                value={formData.stock}
                onChange={(e) => handleChange('stock', parseInt(e.target.value) || 0)}
                min="0"
                step="1"
                aria-describedby="modal-stock-help"
                disabled={isSubmitting}
              />
              <p id="modal-stock-help" className="mt-1 text-xs text-muted-foreground">Nombre d’unités actuellement disponibles.</p>
            </div>

            <div>
              <Label htmlFor="alert_threshold">Seuil d’alerte stock bas *</Label>
              <Input
                id="alert_threshold"
                type="number"
                placeholder="5"
                value={formData.alert_threshold}
                onChange={(e) => handleChange('alert_threshold', parseInt(e.target.value) || 0)}
                min="0"
                step="1"
                disabled={isSubmitting}
              />
              <p className="mt-1 text-xs text-muted-foreground">Une alerte s’affiche dès que le stock atteint ou passe sous ce seuil.</p>
            </div>

            <div className="space-y-2 md:col-span-2 rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/5 via-card to-accent/5 p-4">
              <div>
                <Label htmlFor="purchase_price_mode">Comment souhaitez-vous saisir le prix d’achat ?</Label>
                <Select
                  value={formData.purchase_price_mode}
                  onValueChange={(value) => handleChange('purchase_price_mode', value as PurchasePriceMode)}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="purchase_price_mode" className="mt-2 bg-background">
                    <SelectValue placeholder="Choisir le type de prix" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unit">Prix unitaire</SelectItem>
                    <SelectItem value="total">Prix total payé</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="purchase_price_amount">
                  {formData.purchase_price_mode === 'total' ? 'Prix total payé pour cette quantité (CFA) *' : 'Prix d’achat unitaire (CFA) *'}
                </Label>
                <Input
                  id="purchase_price_amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.purchase_price_amount}
                  onChange={(e) => handleChange('purchase_price_amount', Number(e.target.value) || 0)}
                  required
                  disabled={isSubmitting}
                />
                {formData.purchase_price_mode === 'total' && (
                  <p className="text-xs leading-5 text-muted-foreground">
                    Si vous avez acheté en gros, choisissez « Prix total » et entrez le montant total payé. L’application calculera le prix unitaire pour vous.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border/70 bg-background/80 p-3">
                  <p className="text-xs text-muted-foreground">Prix de revient par unité enregistré</p>
                  <p className="mt-1 font-semibold">{purchasePreview ? `${purchasePreview.buy_price.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA` : 'Quantité requise'}</p>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/80 p-3">
                  <p className="text-xs text-muted-foreground">Coût total du stock enregistré</p>
                  <p className="mt-1 font-semibold">{purchasePreview ? `${purchasePreview.total_buy_price.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA` : 'Quantité requise'}</p>
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="sell_price">Prix de vente par unité (CFA) *</Label>
              <Input
                id="sell_price"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={formData.sell_price}
                onChange={(e) => handleChange('sell_price', parseFloat(e.target.value) || 0)}
                min="0"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="flex space-x-3 pt-4">
            <Button 
              type="submit" 
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sauvegarde...' : (product ? 'Modifier le produit' : 'Créer le produit')}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose} 
              className="flex-1"
              disabled={isSubmitting}
            >
              Annuler
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};