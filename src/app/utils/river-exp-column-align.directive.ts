import { AfterViewInit, Directive, ElementRef, OnDestroy } from '@angular/core';

@Directive({
  selector: 'ul[riverExpColumnAlign]',
  standalone: false
})
export class RiverExpColumnAlignDirective implements AfterViewInit, OnDestroy {
  private readonly list: HTMLUListElement;
  private mutationObserver?: MutationObserver;
  private resizeObserver?: ResizeObserver;
  private alignmentTimeout?: ReturnType<typeof setTimeout>;

  constructor(element: ElementRef<HTMLUListElement>) {
    this.list = element.nativeElement;
  }

  ngAfterViewInit(): void {
    if (typeof MutationObserver !== 'undefined') {
      this.mutationObserver = new MutationObserver(this.scheduleAlignment);
      this.mutationObserver.observe(this.list, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.scheduleAlignment);
      this.resizeObserver.observe(this.list);
    }

    if (typeof window !== 'undefined') window.addEventListener('resize', this.scheduleAlignment);
    this.scheduleAlignment();
  }

  ngOnDestroy(): void {
    this.mutationObserver?.disconnect();
    this.resizeObserver?.disconnect();
    if (typeof window !== 'undefined') window.removeEventListener('resize', this.scheduleAlignment);
    if (this.alignmentTimeout !== undefined) clearTimeout(this.alignmentTimeout);
  }

  private readonly scheduleAlignment = (): void => {
    if (this.alignmentTimeout !== undefined) clearTimeout(this.alignmentTimeout);
    this.alignmentTimeout = setTimeout(() => {
      this.alignmentTimeout = undefined;
      this.alignColumnLabels();
    });
  };

  private alignColumnLabels(): void {
    const rows = [...this.list.querySelectorAll<HTMLElement>('.river-exp-row')];
    rows.forEach(row => row.style.removeProperty('--river-exp-label-width'));

    const visibleRows = rows.flatMap(row => {
      const label = row.querySelector<HTMLElement>(':scope > :first-child');
      const value = row.querySelector<HTMLElement>('.river-exp-value');
      if (!label || !value || row.getBoundingClientRect().width === 0) return [];
      return [{ row, label, value }];
    });
    if (visibleRows.length === 0) return;

    const widestRow = Math.max(...visibleRows.map(({ row, label, value }) => {
      const rowStyle = getComputedStyle(row);
      const rowGap = parseFloat(rowStyle.columnGap) || 0;
      return label.getBoundingClientRect().width + rowGap + value.getBoundingClientRect().width;
    }));
    this.list.style.setProperty('--river-exp-column-width', `${Math.ceil(widestRow)}px`);

    const style = getComputedStyle(this.list);
    const paddingLeft = parseFloat(style.paddingLeft) || 0;
    const paddingRight = parseFloat(style.paddingRight) || 0;
    const borderLeft = parseFloat(style.borderLeftWidth) || 0;
    const gap = parseFloat(style.columnGap) || 0;
    const contentWidth = this.list.clientWidth - paddingLeft - paddingRight;
    const specifiedColumnWidth = parseFloat(style.columnWidth);
    const specifiedColumnCount = parseInt(style.columnCount, 10);
    const columnCount = Number.isFinite(specifiedColumnCount) && specifiedColumnCount > 0
      ? specifiedColumnCount
      : Number.isFinite(specifiedColumnWidth) && specifiedColumnWidth > 0
        ? Math.max(1, Math.floor((contentWidth + gap) / (specifiedColumnWidth + gap)))
        : 1;
    const columnWidth = (contentWidth - gap * (columnCount - 1)) / columnCount;
    const firstColumnLeft = this.list.getBoundingClientRect().left + borderLeft + paddingLeft;
    const columnStride = columnWidth + gap;
    const labelsByColumn = new Map<number, { row: HTMLElement; width: number }[]>();

    visibleRows.forEach(({ row, label }) => {
      const listItem = row.closest('li');
      if (!listItem) return;

      const itemRect = listItem.getBoundingClientRect();

      const columnIndex = Math.min(
        columnCount - 1,
        Math.max(0, Math.round((itemRect.left - firstColumnLeft) / columnStride))
      );
      const columnRows = labelsByColumn.get(columnIndex) ?? [];
      columnRows.push({ row, width: label.getBoundingClientRect().width });
      labelsByColumn.set(columnIndex, columnRows);
    });

    labelsByColumn.forEach(columnRows => {
      const labelWidth = `${Math.ceil(Math.max(...columnRows.map(item => item.width)))}px`;
      columnRows.forEach(({ row }) => row.style.setProperty('--river-exp-label-width', labelWidth));
    });
  }
}
