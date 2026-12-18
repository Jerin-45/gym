import * as React from 'react';
import { cn } from '@ofs/utils';

export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className="w-full overflow-x-auto border border-[#E5E5E5]">
    <table
      className={cn(
        'w-full border-collapse text-left text-sm bg-white tabular-nums',
        className
      )}
      {...props}
    >
      {children}
    </table>
  </div>
);

export const TableHead: React.FC<
  React.HTMLAttributes<HTMLTableSectionElement>
> = ({ className, children, ...props }) => (
  <thead className={cn('bg-[#101010] text-white', className)} {...props}>
    {children}
  </thead>
);

export const TableBody: React.FC<
  React.HTMLAttributes<HTMLTableSectionElement>
> = ({ className, children, ...props }) => (
  <tbody className={cn('divide-y divide-[#E5E5E5]', className)} {...props}>
    {children}
  </tbody>
);

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  className,
  children,
  ...props
}) => (
  <tr
    className={cn('hover:bg-[#F5F5F5]/70 transition-colors', className)}
    {...props}
  >
    {children}
  </tr>
);

export const TableHeaderCell: React.FC<
  React.ThHTMLAttributes<HTMLTableCellElement>
> = ({ className, children, ...props }) => (
  <th
    className={cn(
      'px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] whitespace-nowrap',
      className
    )}
    {...props}
  >
    {children}
  </th>
);

export const TableCell: React.FC<
  React.TdHTMLAttributes<HTMLTableCellElement>
> = ({ className, children, ...props }) => (
  <td
    className={cn('px-4 py-3 text-[#101010] align-middle', className)}
    {...props}
  >
    {children}
  </td>
);
