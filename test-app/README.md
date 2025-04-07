# test app

This is a test app for the User Journey Documenter Chrome extension.

It is a simple angular based ecommerce app that sells t-shirts to assit with automated e2e testing of the chrome extension. 

It is only intended to run on local host. 

It has a product search that shows 3 t-shirts with prices and a add to cart button. 

When the add to cart button is clicked it will add the t-shirt to the cart and show a success message. 

The cart can be viewed by clicking on the cart icon in the top right corner. 

When the cart icon is clicked it will show the cart contents and a checkout button. 

When the checkout button is clicked it will show a success message. 

the user interactions of product search, add to cart, and proceed to checkout trigger XHR requests to a mocked backend API with fake data. 


## implementation

App should follow standards of stict TSC compiler settings, inline styles, and inline templates, and standalone components. It should also generally follow angular best practices