import { serveFile } from '@/lib/files/serve'

export const GET = async (request: Request, { params }: RouteContext<'/api/files/[...path]'>) =>
    serveFile(request, (await params).path)
