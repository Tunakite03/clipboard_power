import { ClipboardItem as ClipboardItemType } from '@/types/clipboard';
import { Pin, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';

interface ClipboardItemProps {
   item: ClipboardItemType;
   isSelected: boolean;
   onTogglePin: (id: string) => void;
   onDelete: (id: string) => void;
   onSelect: () => void;
   onPaste: () => void;
}

export function ClipboardItem({ item, isSelected, onTogglePin, onDelete, onSelect, onPaste }: ClipboardItemProps) {
   const preview = item.text.length > 100 ? item.text.substring(0, 100) + '...' : item.text;
   const displayText = preview.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
   const getTimeAgo = () => {
      if (!item.createdAt) return null;
      const now = Date.now();
      const created = new Date(item.createdAt).getTime();
      const diff = Math.floor((now - created) / 1000);

      if (diff < 60) return 'now';
      if (diff < 3600) return `${Math.floor(diff / 60)}m`;
      if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
      return `${Math.floor(diff / 86400)}d`;
   };

   const timeAgo = getTimeAgo();

   return (
      <div
         className={cn(
            'group relative flex items-start gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-150',
            isSelected ? 'bg-primary text-primary-foreground shadow-md' : 'hover:bg-secondary/80'
         )}
         onClick={onSelect}
         onDoubleClick={onPaste}
      >
         {/* Pin indicator */}
         {item.pinned && (
            <div className='absolute -left-0.5 top-1/2 -translate-y-1/2 w-1 h-4 rounded-r-full bg-amber-400' />
         )}

         {/* Content */}
         <div className='flex-1 min-w-0'>
            <p
               className={cn(
                  'text-[13px] leading-relaxed truncate',
                  isSelected ? 'text-primary-foreground' : 'text-foreground'
               )}
            >
               {displayText}
            </p>

            {/* Meta info */}
            <div className='flex items-center gap-2 mt-1'>
               {item.pinned && (
                  <Badge
                     variant='outline'
                     className={cn(
                        'h-4 px-1.5 text-[9px] font-medium border-amber-400/50',
                        isSelected ? 'text-amber-200 border-amber-200/50' : 'text-amber-500'
                     )}
                  >
                     <Pin className='w-2 h-2 mr-0.5 fill-current' />
                     Pinned
                  </Badge>
               )}

               <span className={cn('text-[10px]', isSelected ? 'text-primary-foreground/60' : 'text-muted-foreground')}>
                  {item.text.length} chars
               </span>
               {timeAgo && (
                  <>
                     <span
                        className={cn(
                           'text-[10px]',
                           isSelected ? 'text-primary-foreground/40' : 'text-muted-foreground/50'
                        )}
                     >
                        •
                     </span>
                     <span
                        className={cn(
                           'text-[10px]',
                           isSelected ? 'text-primary-foreground/60' : 'text-muted-foreground'
                        )}
                     >
                        {timeAgo}
                     </span>
                  </>
               )}
            </div>
         </div>

         {/* Actions */}
         <div
            className={cn(
               'flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity',
               isSelected && 'opacity-100'
            )}
         >
            <button
               onClick={(e) => {
                  e.stopPropagation();
                  onTogglePin(item.id);
               }}
               className={cn(
                  'flex items-center justify-center w-6 h-6 rounded-md transition-colors',
                  isSelected
                     ? 'hover:bg-primary-foreground/10 text-primary-foreground'
                     : item.pinned
                     ? 'text-amber-500 hover:bg-amber-500/10'
                     : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
               )}
               title={item.pinned ? 'Unpin' : 'Pin'}
            >
               <Pin className={cn('w-3.5 h-3.5', item.pinned && 'fill-current')} />
            </button>
            <button
               onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item.id);
               }}
               className={cn(
                  'flex items-center justify-center w-6 h-6 rounded-md transition-colors',
                  isSelected
                     ? 'hover:bg-primary-foreground/10 text-primary-foreground'
                     : 'text-muted-foreground hover:text-destructive hover:bg-destructive/10'
               )}
               title='Delete'
            >
               <Trash2 className='w-3.5 h-3.5' />
            </button>
         </div>
      </div>
   );
}
