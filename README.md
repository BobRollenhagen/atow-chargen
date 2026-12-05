# Atow

This project isn't dead, I swear. [Try it!](https://aerollen.github.io/atow-chargen/)

Its still rough around the edges and not all affiliations are implemented yet but the bones are starting to set.  I am looking for feedback, and bugs in either the program or incorrect values found in either rules documents or implementation by the program.  

If you have a battletech forums account and not a github account there is a thread [here](https://www.battletech.com/forums/index.php/topic,92119.0.html) for a free form discussion of the project.

## What is implemented sofar

Stage 0-4 options for all implemented affiliations, which are era aware and automatically update as the character ages.

The following affiliations are implemented, with all subaffiliations in each era and stage spcific options.
* Capellan Confederation
* Draconics Combine

Automatically aggregating experience and requriements from each stage.

## Goals

I am going to add a blurb here about long term ideas

* eventually I want to have it so users can define their own homebrew and have the system just accept it.
* have some kind of fleshout system, so like you could select [planet bob](https://www.sarna.net/wiki/Bob) as a home planet and
    * the system's language of english would have some kind of indication that probably should be picked
    * other thoughts...
* an identity system that would
    * handle alternative identities and track which traits are assigned to which
    * append titles to idenities, so like a professional title like Doctor would display the name `Dr. John Doe` instead of just `John Doe`
    * A summary of relations and assets via traits like dependents, connections, vehicle, etc.
* A timeline view of the characters life with noteworthy or important details being identified
* A tool to generate _in-universe_ GM resources like...
    * an intelligence agency dossier file of the character
    * a CV or resume like file
    * a social media like profile view


# For Developers

I am not opposed to the usage of AI, but any PRs that I cannot understand or lack clear descriptions of what is being address are probably not likely to be accepted without further communication.

This is an Agular project with almost everything sofar being handrolled.  As other dependencies are added I'll probably update this.

Most of what is below is just the default boiler plate stuff that should probably be expanded and updated.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/atow-chargen/browser` directory.

## Running unit tests

Run `ng test` to execute the unit tests.

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.