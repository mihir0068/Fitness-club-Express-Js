export default class RegisterResponse {
  constructor(user) {
    this.id = user.id;
    this.firstName = user.firstName;
    this.lastName = user.lastName;
    this.email = user.email;
    this.mobileNo = user.mobileNo;
    this.pin = user.pin;
    this.gyms = user.gyms?.map(g => ({
      id: g.id,
      name: g.name,
      location: g.location
    })) || [];
  }
}
