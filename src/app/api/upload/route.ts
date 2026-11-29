import { NextResponse } from 'next/server'
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { isAdmin } from '@/lib/session'

// Issues short-lived tokens so the browser uploads images straight to Vercel Blob.
// Uploading directly (instead of through this function) avoids Vercel's 4.5 MB request body limit,
// so full-size phone photos work.
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        if (!(await isAdmin())) throw new Error('Não autorizado')
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
          maximumSizeInBytes: 20 * 1024 * 1024,
          addRandomSuffix: true
        }
      }
    })
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha no upload'
    return NextResponse.json({ error: message }, { status: message === 'Não autorizado' ? 401 : 400 })
  }
}
