import { Component } from '@angular/core';

@Component({
  selector: 'app-history',
  templateUrl: './history.component.html',
  styleUrls: ['./history.component.css']
})
export class HistoryComponent {

  searchText = '';
  selectedPlatform = 'All';

  selectedAd: any = null;

  platforms = ['All', 'Instagram', 'Facebook', 'WhatsApp', 'Google'];

  history = [
    {
      id: 1,
      name: 'New Year Special Offer',
      platform: 'Instagram',
      category: 'Fashion',
      date: '26 Dec 2026',
      status: 'Generated',
      caption: 'Celebrate New Year with exciting offers! Shop now and enjoy amazing discounts.',
      hashtags: '#NewYear #SpecialOffer #Shopping'
    },
    {
      id: 2,
      name: 'Restaurant Grand Opening',
      platform: 'Facebook',
      category: 'Restaurant',
      date: '25 Dec 2026',
      status: 'Generated',
      caption: 'Something delicious is coming! Visit our restaurant and enjoy amazing food.',
      hashtags: '#Restaurant #FoodLovers #GrandOpening'
    },
    {
      id: 3,
      name: 'Digital Marketing Services',
      platform: 'WhatsApp',
      category: 'Digital Services',
      date: '24 Dec 2026',
      status: 'Generated',
      caption: 'Grow your business online with professional digital marketing services.',
      hashtags: '#DigitalMarketing #BusinessGrowth'
    },
    {
      id: 4,
      name: 'Google Business Promotion',
      platform: 'Google',
      category: 'Business',
      date: '23 Dec 2026',
      status: 'Generated',
      caption: 'Get more customers and grow your business with our services.',
      hashtags: '#GoogleAds #BusinessPromotion'
    },
    {
      id: 5,
      name: 'Winter Sale Campaign',
      platform: 'Instagram',
      category: 'Fashion',
      date: '22 Dec 2026',
      status: 'Generated',
      caption: 'Winter sale is here! Grab your favourite products at special prices.',
      hashtags: '#WinterSale #Fashion'
    }
  ];

  get filteredHistory() {
    return this.history.filter(item => {
      const matchesSearch =
        item.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
        item.category.toLowerCase().includes(this.searchText.toLowerCase());

      const matchesPlatform =
        this.selectedPlatform === 'All' ||
        item.platform === this.selectedPlatform;

      return matchesSearch && matchesPlatform;
    });
  }

  get totalHistory() {
    return this.history.length;
  }

  viewAd(ad: any) {
    this.selectedAd = ad;
  }

  closeAd() {
    this.selectedAd = null;
  }

  copyContent(ad: any) {
    const content = `${ad.name}\n\n${ad.caption}\n\n${ad.hashtags}`;

    navigator.clipboard.writeText(content)
      .then(() => alert('Advertisement copied successfully!'))
      .catch(() => alert('Unable to copy content.'));
  }
}