import { detectAttachmentType } from './attachment-rules';

describe('detectAttachmentType (magic bytes)', () => {
  it('reconoce jpg, png y pdf', () => {
    expect(detectAttachmentType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe('image/jpeg');
    expect(detectAttachmentType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))?.mime).toBe(
      'image/png',
    );
    expect(detectAttachmentType(Buffer.from('%PDF-1.7'))?.mime).toBe('application/pdf');
  });

  it('rechaza cualquier otra cosa, aunque se llame .jpg', () => {
    expect(detectAttachmentType(Buffer.from('<script>alert(1)</script>'))).toBeNull();
    expect(detectAttachmentType(Buffer.alloc(0))).toBeNull();
  });
});
