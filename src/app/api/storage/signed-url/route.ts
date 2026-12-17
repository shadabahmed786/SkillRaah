import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const documentId = searchParams.get('documentId');

  if (!documentId) {
    return NextResponse.json({ error: 'documentId is required' }, { status: 400 });
  }

  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('id, bucket_name, file_path')
    .eq('id', documentId)
    .maybeSingle();

  if (docError || !doc) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(doc.bucket_name || 'learning-materials')
    .createSignedUrl(doc.file_path, 300);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: 'Unable to generate download URL' },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
