import type { ApiProduct } from '@/types/product.type';
import type { Listing, ListingStatus, ListingVariant } from '@/types/listings.type';

function deriveListingStatus(product: ApiProduct): ListingStatus {
  switch (product.publicationStatus) {
    case 'under_review':
      return 'in_review';
    case 'paused':
      return 'hidden';
    case 'published':
    default:
      // Backward compatibility: si publicationStatus es undefined, caer a isActive
      return product.isActive ? 'active' : 'hidden';
  }
}

export function mapApiProductToListing(product: ApiProduct): Listing {
  const variants: ListingVariant[] = product.variants.map((v) => {
    const cost = parseFloat(v.cost);
    const suggestedPrice = parseFloat(v.suggestedPrice);

    return {
      id: v.id,
      name: v.values.join(' / '),
      stock: v.stock,
      droppersPrice: cost,
      suggestedPrice: suggestedPrice,
      visible: v.isActive ?? true,
    };
  });

  return {
    id: product.id,
    name: product.name,
    imageUrl: product.images[0]?.url,
    tags: product.category ? [product.category.name] : [],
    status: deriveListingStatus(product),
    variants,
    moderationNote: product.moderationNote ?? null,
  };
}

export function mapApiProductsToListings(products: ApiProduct[]): Listing[] {
  return products.map(mapApiProductToListing);
}