describe('autosizing inputs', () => {
  beforeEach(() => cy.visit('/'));

  for (const selector of ['input[autoSizeInput]', 'input[cdkInputAutosize]']) {
    it(`grows and shrinks ${selector} in the browser`, () => {
      cy.get(selector).first().as('field').type('i');
      cy.get<HTMLInputElement>('@field').then(($field) => {
        const narrow = $field[0].getBoundingClientRect().width;
        cy.get('@field').type('WWWWWWWW');
        cy.get<HTMLInputElement>('@field').should(($wide) => {
          expect($wide[0].getBoundingClientRect().width).to.be.greaterThan(
            narrow
          );
        });
        cy.get('@field').clear();
        cy.get('@field').type('i');
        cy.get<HTMLInputElement>('@field').should(($narrow) => {
          expect($narrow[0].getBoundingClientRect().width).to.equal(narrow);
        });
      });
    });
  }
});
