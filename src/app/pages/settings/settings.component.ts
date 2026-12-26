import { Component } from '@angular/core';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent {

  activeTab = 'profile';

  profile = {
    fullName: 'Digital Business',
    email: 'hello@digitalbusiness.com',
    mobile: '',
    businessName: 'Digital Business With AI'
  };

  business = {
    category: 'Digital Marketing',
    website: '',
    location: 'Pune, India'
  };

  preferences = {
    language: 'Marathi',
    tone: 'Professional',
    platform: 'Instagram'
  };

  notifications = {
    email: true,
    campaign: true,
    productUpdates: false
  };

  selectTab(tab: string) {
    this.activeTab = tab;
  }

  saveSettings() {
    alert('Settings saved successfully!');
  }

}