import { supabase } from './supabase'

// Screenshots live in the PRIVATE Storage bucket "screenshots".
// Path: <user_id>/<use_case_id>/<time>-<file name>
// The Storage policies (supabase/migrations/002_screenshots.sql) use that path to decide
// who may see a file: only the author and managers.

export const SCREENSHOT_BUCKET = 'screenshots'
export const SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024 // 5 MB, same as the bucket limit
export const SCREENSHOT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

// Returns an error message for a file we should not upload, or '' when it is fine.
export function checkScreenshotFile(file) {
  if (!SCREENSHOT_TYPES.includes(file.type)) return 'The screenshot must be a PNG, JPG, WEBP or GIF image.'
  if (file.size > SCREENSHOT_MAX_BYTES) return 'The screenshot is too big. The limit is 5 MB.'
  return ''
}

// Uploads the file. Returns { path } or { error }.
export async function uploadScreenshot(userId, useCaseId, file) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${userId}/${useCaseId}/${Date.now()}-${safeName}`

  const { error } = await supabase.storage
    .from(SCREENSHOT_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false })

  return error ? { error: error.message } : { path }
}

// Deletes a file. Failing is not serious (the file is just left over), so it only logs.
export async function removeScreenshot(path) {
  if (!path) return
  const { error } = await supabase.storage.from(SCREENSHOT_BUCKET).remove([path])
  if (error) console.warn('Could not delete old screenshot:', error.message)
}

// A private file can only be opened with a signed link that expires (here after 1 hour).
export async function getScreenshotUrl(path) {
  const { data, error } = await supabase.storage
    .from(SCREENSHOT_BUCKET)
    .createSignedUrl(path, 60 * 60)
  return error ? null : data.signedUrl
}
