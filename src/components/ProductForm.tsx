
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Package, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useApp, Product } from '@/contexts/AppContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { calculateProductPurchasePrices, getStockStatus, PurchasePriceMode } from '@/lib/productPricing';
import { toast } from 'sonner';

interface ProductFormProps {
  product?: Product;
  onClose: () => void;
}

interface ProductFormData {
  name: string;
  category_id: string;
  stock: number;
  alert_threshold: number;
  purchase_price_mode: PurchasePriceMode;
  purchase_price_amount: number;
  sell_price: number;
  unit_id: string;
}

export function ProductForm({ product, onClose }: ProductFormProps) {
  const { categories, units, addProduct, updateProduct } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors }
  } = useForm<ProductFormData>({
    defaultValues: product ? {
      name: product.name,
      category_id: categories.find(c => c.name === product.category)?.id || '',
      stock: product.stock,
      alert_threshold: product.alert_threshold,
      purchase_price_mode: 'unit',
      purchase_price_amount: product.buy_price,
      sell_price: product.sell_price,
      unit_id: units.find(u => u.symbol === product.unit)?.id || ''
    } : {
      name: '',
      category_id: '',
      unit_id: '',
      stock: 0,
      alert_threshold: 5,
      purchase_price_mode: 'unit',
      purchase_price_amount: 0,
      sell_price: 0
    }
  });

  const watchedCategoryId = watch('category_id');
  const watchedUnitId = watch('unit_id');
  const purchasePriceMode = watch('purchase_price_mode');
  const stockValue = Number(watch('stock') ?? 0);
  const purchasePriceAmount = Number(watch('purchase_price_amount') ?? 0);
  let purchasePreview: ReturnType<typeof calculateProductPurchasePrices> | null = null;

  try {
    purchasePreview = calculateProductPurchasePrices(stockValue, purchasePriceAmount, purchasePriceMode || 'unit');
  } catch {
    purchasePreview = null;
  }

  const onSubmit = async (data: ProductFormData) => {
    setIsSubmitting(true);
    
    try {
      console.log('Form data being submitted:', data);
      const purchasePrices = calculateProductPurchasePrices(
        Number(data.stock),
        Number(data.purchase_price_amount),
        data.purchase_price_mode
      );
      
      const productData = {
        name: data.name,
        category_id: data.category_id,
        stock: Number(data.stock),
        alert_threshold: Number(data.alert_threshold),
        ...purchasePrices,
        sell_price: Number(data.sell_price),
        unit_id: data.unit_id,
        status: getStockStatus(Number(data.stock), Number(data.alert_threshold))
      };

      console.log('Product data formatted for backend:', productData);

      if (product) {
        await updateProduct(product.id, productData);
      } else {
        await addProduct(productData);
      }

      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible d’enregistrer le produit.');
    } catch (error) {
      console.error('Error in form submission:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (categories.length === 0 || units.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-2xl border border-border bg-background p-6 text-foreground shadow-2xl">
          <div className="text-center">
            <h3 className="mb-4 text-lg font-semibold">Configuration requise</h3>
            <p className="mb-4 text-muted-foreground">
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
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-border bg-background text-foreground shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/95 p-5 backdrop-blur md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Package className="h-5 w-5" /></div>
            <div>
              <h3 className="text-lg font-semibold">{product ? 'Modifier le produit' : 'Nouveau produit'}</h3>
              <p className="text-sm text-muted-foreground">Renseignez le stock et son prix de revient.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            disabled={isSubmitting}
            aria-label="Fermer le formulaire"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 p-5 md:p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Nom du produit *</Label>
              <Input
                id="name"
                {...register('name', { required: 'Le nom est requis' })}
                placeholder="Ex. : T-shirt coton"
                disabled={isSubmitting}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="category_id">Catégorie *</Label>
              <Controller
                name="category_id"
                control={control}
                rules={{ required: 'Sélectionnez une catégorie.' }}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                    <SelectTrigger aria-invalid={Boolean(errors.category_id)}>
                      <SelectValue placeholder="Sélectionner une catégorie" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.category_id && <p className="text-sm text-destructive">{errors.category_id.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="unit_id">Unité de comptage *</Label>
              <Controller
                name="unit_id"
                control={control}
                rules={{ required: 'Sélectionnez une unité.' }}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                    <SelectTrigger aria-invalid={Boolean(errors.unit_id)}>
                      <SelectValue placeholder="Sélectionner une unité" />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>{unit.name} ({unit.symbol})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.unit_id && <p className="text-sm text-destructive">{errors.unit_id.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock">Quantité en stock *</Label>
              <Input
                id="stock"
                type="number"
                {...register('stock', { 
                  valueAsNumber: true,
                  required: 'Le stock est requis',
                  min: { value: 0, message: 'La quantité ne peut pas être négative' },
                  validate: value => Number.isInteger(value) || 'La quantité doit être un nombre entier'
                })}
                min="0"
                step="1"
                aria-describedby="stock-help"
                disabled={isSubmitting}
              />
              <p id="stock-help" className="text-xs text-muted-foreground">Nombre d’unités actuellement disponibles.</p>
              {errors.stock && (
                <p className="text-sm text-destructive">{errors.stock.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="alert_threshold">Seuil d’alerte stock bas *</Label>
              <Input
                id="alert_threshold"
                type="number"
                {...register('alert_threshold', { 
                  valueAsNumber: true,
                  required: 'Le seuil d\'alerte est requis',
                  min: { value: 0, message: 'Le seuil ne peut pas être négatif' },
                  validate: value => Number.isInteger(value) || 'Le seuil doit être un nombre entier'
                })}
                min="0"
                step="1"
                aria-describedby="threshold-help"
                disabled={isSubmitting}
              />
              <p id="threshold-help" className="text-xs text-muted-foreground">Une alerte s’affiche dès que le stock atteint ou passe sous ce seuil.</p>
              {errors.alert_threshold && (
                <p className="text-sm text-destructive">{errors.alert_threshold.message}</p>
              )}
            </div>
          </div>

          <section className="space-y-4 rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/5 via-card to-accent/5 p-4 md:p-5">
            <div className="space-y-1">
              <Label htmlFor="purchase_price_mode">Comment souhaitez-vous saisir le prix d’achat ?</Label>
              <Controller
                name="purchase_price_mode"
                control={control}
                render={({ field }) => (
                  <Select value={field.value || 'unit'} onValueChange={field.onChange} disabled={isSubmitting}>
                    <SelectTrigger id="purchase_price_mode" className="bg-background">
                      <SelectValue placeholder="Choisir le type de prix" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unit">Prix unitaire</SelectItem>
                      <SelectItem value="total">Prix total payé</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="purchase_price_amount">
                {purchasePriceMode === 'total' ? 'Prix total payé pour cette quantité (CFA) *' : 'Prix d’achat unitaire (CFA) *'}
              </Label>
              <Input
                id="purchase_price_amount"
                type="number"
                step="0.01"
                {...register('purchase_price_amount', { 
                  valueAsNumber: true,
                  required: 'Le prix d’achat est requis',
                  min: { value: 0, message: 'Le prix ne peut pas être négatif' },
                  validate: value => purchasePriceMode !== 'total' || stockValue > 0 || Number(value) === 0 || 'Saisissez une quantité en stock pour calculer le prix unitaire.'
                })}
                min="0"
                disabled={isSubmitting}
              />
              {purchasePriceMode === 'total' && (
                <p className="text-sm leading-5 text-muted-foreground">
                  Si vous avez acheté en gros, choisissez « Prix total » et entrez le montant total payé. L’application calculera le prix unitaire pour vous.
                </p>
              )}
              {errors.purchase_price_amount && (
                <p className="text-sm text-destructive">{errors.purchase_price_amount.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-background/80 p-3">
                <p className="text-xs text-muted-foreground">Prix de revient par unité enregistré</p>
                <p className="mt-1 font-semibold text-foreground">{purchasePreview ? `${purchasePreview.buy_price.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA` : 'Quantité requise'}</p>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/80 p-3">
                <p className="text-xs text-muted-foreground">Coût total du stock enregistré</p>
                <p className="mt-1 font-semibold text-foreground">{purchasePreview ? `${purchasePreview.total_buy_price.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA` : 'Quantité requise'}</p>
              </div>
            </div>
          </section>

          <div className="space-y-2">
            <Label htmlFor="sell_price">Prix de vente par unité (CFA) *</Label>
            <Input
              id="sell_price"
              type="number"
              step="0.01"
              {...register('sell_price', { 
                valueAsNumber: true,
                required: 'Le prix de vente est requis',
                min: { value: 0, message: 'Le prix ne peut pas être négatif' }
              })}
              min="0"
              disabled={isSubmitting}
            />
            {errors.sell_price && (
              <p className="text-sm text-destructive">{errors.sell_price.message}</p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row">
            <Button 
              type="submit" 
              className="flex-1 rounded-xl"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <LoadingSpinner size="sm" text={product ? 'Modification...' : 'Création...'} />
              ) : (
                product ? 'Modifier le produit' : 'Créer le produit'
              )}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose} 
              className="flex-1 rounded-xl"
              disabled={isSubmitting}
            >
              Annuler
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
