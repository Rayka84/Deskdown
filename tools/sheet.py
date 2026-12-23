import sys; from PIL import Image
out='/var/tmp/dd/shots/'; ids=sys.argv[1:]
ims=[Image.open(out+f'{i}-{m}.png').convert('RGB') for i in ids for m in ('day','night')]
w,h=ims[0].size; s=Image.new('RGB',(w*2,h*len(ids)))
for k,im in enumerate(ims): s.paste(im,((k%2)*w,(k//2)*h))
s.save(out+'sheet.jpg',quality=88)
