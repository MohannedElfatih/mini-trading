import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LucideMoon, LucideSun, LucideTrendingUp } from '@lucide/angular';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { MarketSocketService } from './core/market-socket.service';
import { ThemeService } from './core/theme.service';
import { MarketStore } from './state/market.store';

@Component({
  imports: [RouterOutlet, RouterLink, LucideMoon, LucideSun, LucideTrendingUp, ...HlmButtonImports],
  selector: 'app-root',
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App implements OnInit {
  private readonly socket = inject(MarketSocketService);
  private readonly store = inject(MarketStore);
  protected readonly theme = inject(ThemeService);

  protected readonly status = computed(() => {
    switch (this.store.connectionStatus()) {
      case 'live':
        return { label: 'Live', dot: 'bg-emerald-500', pulse: true };
      case 'reconnecting':
        return { label: 'Reconnecting', dot: 'bg-amber-500', pulse: true };
      case 'connecting':
        return { label: 'Connecting', dot: 'bg-muted-foreground', pulse: false };
      default:
        return { label: 'Offline', dot: 'bg-muted-foreground', pulse: false };
    }
  });

  ngOnInit(): void {
    this.theme.init();
    this.socket.connect();
  }
}
