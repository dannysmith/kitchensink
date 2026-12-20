import { type CollectionEntry, getCollection } from 'astro:content'

type Product = NonNullable<CollectionEntry<'docs'>['data']['product']>

/**
 * Whether a product has been released, which is when it has a release page. So its
 * downloads appear when the site's deployed for its first release.
 */
export async function isReleased(product: Product): Promise<boolean> {
  const docs = await getCollection('docs')
  return docs.some(({ data }) => data.product === product)
}
