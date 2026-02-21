import { Controller, Get, Render, Param } from '@nestjs/common';

@Controller()
export class AppController {

  @Get()
  @Render('pages/home')
  getHomePage() {
    return {
      title: 'The Gratitude Archive - A digital collection of unsent messages of thanks and appreciation',
      currentPage: 'home',
      // user больше не передается - авторизация будет настоящей позже
    };
  }

  @Get('about')
  @Render('pages/about')
  getAboutPage() {
    return {
      title: 'About - The Gratitude Archive',
      currentPage: 'about',
    };
  }

  @Get('donate')
  @Render('pages/donate')
  getDonatePage() {
    return {
      title: 'Donate - The Gratitude Archive',
      currentPage: 'donate',
    };
  }

  @Get('terms')
  @Render('pages/terms')
  getTermsPage() {
    return {
      title: 'Terms - The Gratitude Archive',
      currentPage: 'terms',
    };
  }

  @Get('card-constructor')
  @Render('pages/card-constructor')
  getCardConstructorPage() {
    return {
      title: 'Create Card - The Gratitude Archive',
      currentPage: 'card-constructor',
      extraScripts: ['/scripts/card_constructor.js'],
    };
  }

  @Get('post/:id')
  @Render('pages/post')
  getPostPage(@Param('id') id: string) {
    const colorClassMap = {
      'blue': 'bg-blue',
      'cian': 'bg-cian',
      'green': 'bg-green',
      'yellow': 'bg-yellow',
      'orange': 'bg-orange',
      'purple': 'bg-purple',
      'pink': 'bg-pink',
      'gray': 'bg-gray',
      'white': 'bg-white'
    };

    // Здесь будет загрузка из базы данных
    const postData = {
      recipient: 'John',
      color: 'blue',
      text: 'Thank you for everything!'
    };

    return {
      title: `Post #${id} - The Gratitude Archive`,
      currentPage: 'post',
      post: {
        recipient: postData.recipient,
        color: postData.color,
        colorClass: colorClassMap[postData.color] || 'bg-white',
        text: postData.text
      }
    };
  }
}