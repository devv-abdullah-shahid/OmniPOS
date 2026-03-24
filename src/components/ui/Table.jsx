import { cn } from '@/lib/utils';

const Table = ({ className, ...props }) => (
  <div className="table-container">
    <table className={cn('w-full caption-bottom text-sm', className)} {...props} />
  </div>
);

const TableHeader = ({ className, ...props }) => (
  <thead className={cn('[&_tr]:border-b [&_tr]:border-border', className)} {...props} />
);

const TableBody = ({ className, ...props }) => (
  <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
);

const TableFooter = ({ className, ...props }) => (
  <tfoot className={cn('bg-primary font-medium text-primary-foreground', className)} {...props} />
);

const TableRow = ({ className, ...props }) => (
  <tr
    className={cn('border-b border-border transition-colors hover:bg-white/5 data-[state=selected]:bg-muted', className)}
    {...props}
  />
);

const TableHead = ({ className, ...props }) => (
  <th
    className={cn('h-12 px-4 text-left align-middle font-medium text-text-secondary [&:has([role=checkbox])]:pr-0', className)}
    {...props}
  />
);

const TableCell = ({ className, ...props }) => (
  <td className={cn('p-4 align-middle [&:has([role=checkbox])]:pr-0', className)} {...props} />
);

const TableCaption = ({ className, ...props }) => (
  <caption className={cn('mt-4 text-sm text-text-secondary', className)} {...props} />
);

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
