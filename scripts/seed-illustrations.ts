/**
 * Puts the cookbook drawings on chapters (cover) and recipes (illustration),
 * following illustrations/illustration-map.json.
 *
 *   pnpm seed:illustrations            fill in empty records only
 *   pnpm seed:illustrations --force    also replace existing covers / illustrations
 *   (npm: npm run seed:illustrations -- --force)
 *
 * Safe to repeat. Only Chapters.cover and Recipes.illustration are written.
 * Run the database migrations first.
 */
import fs from 'fs'
import path from 'path'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { ILLUSTRATION_PREFIX, isIllustration } from '../src/lib/isIllustration'

type IllustrationMap = { chapters: Record<string, string>; recipes: Record<string, string> }
type Report = { set: number; skipped: number; notInDatabase: string[]; notInMap: string[] }

const DIR = path.resolve(process.cwd(), 'illustrations')
const force = process.argv.includes('--force')

/** Without the Blob token, files are saved to this computer: fine locally, broken images on a hosted site. */
function checkTarget() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || ''
  const host = URL.canParse(url) ? new URL(url).hostname : ''
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(host)
  if (!local && !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error(
      `The database (${host || 'unknown host'}) is not local, but BLOB_READ_WRITE_TOKEN is not set. ` +
        'The images would be saved on this computer and show as broken on the site. Nothing was changed.',
    )
  }
}

/** "chapters/poultry/technique/truss-chicken.png" → "Truss chicken illustration" */
function altFor(file: string) {
  const words = path.basename(file, path.extname(file)).replace(/-/g, ' ')
  return `${words[0].toUpperCase()}${words.slice(1)} illustration`
}

/** Returns the Media id for an image, uploading it the first time. The stored name is built from the full path. */
function createUploader(payload: Payload) {
  const ids = new Map<string, number>()
  const stats = { uploaded: 0, reused: 0 }
  const idFor = async (file: string) => {
    const known = ids.get(file)
    if (known) return known
    const name = ILLUSTRATION_PREFIX + file.replace(/\//g, '-')
    const { docs } = await payload.find({
      collection: 'media',
      where: { filename: { equals: name } },
      limit: 1,
      depth: 0,
    })
    let id = docs[0]?.id
    if (id) stats.reused++
    else {
      const data = fs.readFileSync(path.join(DIR, file))
      const media = await payload.create({
        collection: 'media',
        data: { alt: altFor(file) },
        file: { data, name, mimetype: 'image/png', size: data.length },
      })
      id = media.id
      stats.uploaded++
    }
    ids.set(file, id)
    return id
  }
  return { idFor, stats }
}

async function assign(
  payload: Payload,
  collection: 'chapters' | 'recipes',
  field: 'cover' | 'illustration',
  map: Record<string, string>,
  idFor: (file: string) => Promise<number>,
): Promise<Report & { otherImage: string[] }> {
  const { docs } = await payload.find({ collection, pagination: false, depth: 1 })
  const bySlug = new Map(docs.map((d) => [d.slug || `(no slug, id ${d.id})`, d]))
  const report = {
    set: 0,
    skipped: 0,
    notInDatabase: Object.keys(map).filter((s) => !bySlug.has(s)),
    notInMap: [...bySlug.keys()].filter((s) => !Object.hasOwn(map, s)),
    otherImage: [] as string[],
  }
  for (const [slug, file] of Object.entries(map)) {
    const doc = bySlug.get(slug)
    if (!doc) continue
    const current = (doc as unknown as Record<string, unknown>)[field]
    if (current && !force) {
      report.skipped++
      if (!isIllustration(current)) report.otherImage.push(slug)
      continue
    }
    // Written straight to the database: payload.update() would re-save the whole record,
    // re-parsing ingredients and bumping the date. updatedAt: null leaves the date alone.
    await payload.db.updateOne({
      collection,
      id: doc.id,
      data: { [field]: await idFor(file), updatedAt: null },
    })
    report.set++
  }
  return report
}

function print(title: string, r: Report) {
  const list = (slugs: string[]) => (slugs.length ? `${slugs.length}: ${slugs.join(', ')}` : 'none')
  console.log(`\n${title}`)
  console.log(`  set:                        ${r.set}`)
  console.log(`  skipped (already had one):  ${r.skipped}`)
  console.log(`  in the map, not in the db:  ${list(r.notInDatabase)}`)
  console.log(`  in the db, not in the map:  ${list(r.notInMap)}`)
}

// Top-level await: `payload run` exits as soon as the module finishes loading.
try {
  checkTarget()
  const map: IllustrationMap = JSON.parse(fs.readFileSync(path.join(DIR, 'illustration-map.json'), 'utf8'))
  const missing = [...new Set([...Object.values(map.chapters), ...Object.values(map.recipes)])].filter(
    (f) => !fs.existsSync(path.join(DIR, f)),
  )
  if (missing.length) throw new Error(`Missing image files, nothing was changed: ${missing.join(', ')}`)

  // Outside production Payload syncs the schema on connect. A seed must never alter tables, so turn that off.
  process.env.PAYLOAD_MIGRATING = 'true'
  const payload = await getPayload({ config })
  const { idFor, stats } = createUploader(payload)
  const chapters = await assign(payload, 'chapters', 'cover', map.chapters, idFor)
  const recipes = await assign(payload, 'recipes', 'illustration', map.recipes, idFor)

  console.log(`\nIllustrations${force ? ' (--force)' : ''}`)
  console.log(`  images uploaded: ${stats.uploaded}, already in Media: ${stats.reused}`)
  print('Chapters', chapters)
  print('Recipes', recipes)
  if (chapters.otherImage.length) {
    console.log(
      `\nNote: ${chapters.otherImage.length} skipped chapters have a cover that is not one of these drawings. ` +
        'Use --force to replace them.',
    )
  }
  process.exit(0)
} catch (err) {
  console.error(err)
  process.exit(1)
}
